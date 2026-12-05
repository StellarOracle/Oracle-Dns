using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Windows;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Microsoft.Win32;
using OracleDns.Models;
using OracleDns.Services;
using OracleDns.Views;

namespace OracleDns.ViewModels;

public enum PresetFilterTab
{
    All,
    Global,
    IranFriendly,
    Favorites
}

/// <summary>
/// Primary MVVM ViewModel coordinating network adapters, DNS changes, benchmarking, DoH, profiles, backup, and logs.
/// </summary>
public partial class MainViewModel : ObservableObject
{
    private readonly INetworkService _networkService;
    private readonly IDnsService _dnsService;
    private readonly IPingService _pingService;
    private readonly ISettingsService _settingsService;
    private readonly ITrayService _trayService;
    private readonly IUpdateService _updateService;
    private readonly ILogService _logService;

    private AppSettings _settings = new();
    private DnsBackup? _backup;
    private bool _isInitializing = true;

    public ObservableCollection<NetworkAdapterInfo> Adapters { get; } = [];
    public ObservableCollection<DnsPreset> AllPresets { get; } = [];
    public ObservableCollection<DnsPreset> FilteredPresets { get; } = [];
    public ObservableCollection<DnsPreset> CustomProfiles { get; } = [];
    public ObservableCollection<LogEntry> LogEntries { get; } = [];

    [ObservableProperty]
    private NetworkAdapterInfo? _selectedAdapter;

    [ObservableProperty]
    private DnsPreset? _selectedPreset;

    [ObservableProperty]
    private bool _isConnected;

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsNotBusy))]
    private bool _isBusy;

    public bool IsNotBusy => !IsBusy;

    [ObservableProperty]
    private bool _isBenchmarking;

    [ObservableProperty]
    private int _activeNavIndex; // 0 = DNS, 1 = Profiles, 2 = Settings

    [ObservableProperty]
    private PresetFilterTab _activeFilter = PresetFilterTab.All;

    [ObservableProperty]
    private string _searchQuery = string.Empty;

    [ObservableProperty]
    private bool _isDarkTheme = true;

    [ObservableProperty]
    private bool _isPersianLanguage;

    [ObservableProperty]
    private bool _enableDoh;

    [ObservableProperty]
    private bool _startWithWindows;

    [ObservableProperty]
    private bool _startMinimized;

    [ObservableProperty]
    private bool _autoApplyLastDns;

    [ObservableProperty]
    private bool _checkUpdatesOnLaunch = true;

    [ObservableProperty]
    private string _statusBadgeText = "AUTOMATIC (DHCP)";

    [ObservableProperty]
    private string _updateBannerText = string.Empty;

    [ObservableProperty]
    private string _updateUrl = string.Empty;

    public bool IsWindows11 => _dnsService.IsWindows11OrNewer();
    public string AppVersion => "1.0.0";

    public event EventHandler<bool>? ThemeChanged;
    public event EventHandler<bool>? LanguageChanged;

    public MainViewModel(
        INetworkService networkService,
        IDnsService dnsService,
        IPingService pingService,
        ISettingsService settingsService,
        ITrayService trayService,
        IUpdateService updateService,
        ILogService logService)
    {
        _networkService = networkService;
        _dnsService = dnsService;
        _pingService = pingService;
        _settingsService = settingsService;
        _trayService = trayService;
        _updateService = updateService;
        _logService = logService;

        _logService.EntryAdded += (_, entry) =>
        {
            System.Windows.Application.Current?.Dispatcher.Invoke(() =>
            {
                LogEntries.Add(entry);
                while (LogEntries.Count > 150)
                    LogEntries.RemoveAt(0);
            });
        };
    }

    public async Task InitializeAsync()
    {
        _isInitializing = true;
        try
        {
            _settings = await _settingsService.LoadSettingsAsync();
            IsDarkTheme = _settings.Theme == AppThemeMode.Dark;
            IsPersianLanguage = _settings.Language == AppLanguage.Persian;
            EnableDoh = _settings.EnableDoh;
            StartWithWindows = _settings.StartWithWindows;
            StartMinimized = _settings.StartMinimized;
            AutoApplyLastDns = _settings.AutoApplyLastDns;
            CheckUpdatesOnLaunch = _settings.CheckForUpdatesOnLaunch;

            ThemeChanged?.Invoke(this, IsDarkTheme);
            LanguageChanged?.Invoke(this, IsPersianLanguage);

            RebuildPresetCatalog();
            await RefreshAdaptersAsync();

            // Capture original DNS backup on first run
            _backup = await _settingsService.LoadBackupAsync();
            if (_backup is null && Adapters.Count > 0)
            {
                _backup = await _dnsService.CaptureBackupAsync([.. Adapters]);
                await _settingsService.SaveBackupAsync(_backup);
                _logService.Info("Initial DNS settings backed up.");
            }

            if (!string.IsNullOrWhiteSpace(_settings.LastPresetId))
            {
                SelectedPreset = AllPresets.FirstOrDefault(p => p.Id == _settings.LastPresetId) ?? AllPresets.FirstOrDefault();
            }
            else
            {
                SelectedPreset = AllPresets.FirstOrDefault();
            }

            _logService.Success($"Oracle v{AppVersion} ready ({Adapters.Count} active adapter(s)).");

            if (_settings.AutoApplyLastDns && SelectedAdapter is not null && SelectedPreset is not null && !IsConnected)
            {
                await ApplySelectedDnsAsync();
            }

            if (_settings.CheckForUpdatesOnLaunch)
            {
                _ = CheckForUpdatesSilentAsync();
            }
        }
        catch (Exception ex)
        {
            _logService.Error($"Initialization failed: {ex.Message}");
        }
        finally
        {
            _isInitializing = false;
            SyncTrayMenu();
        }
    }

    private void RebuildPresetCatalog()
    {
        AllPresets.Clear();
        CustomProfiles.Clear();

        foreach (var builtIn in PresetCatalog.GetBuiltInPresets())
        {
            builtIn.IsFavorite = _settings.FavoritePresetIds.Contains(builtIn.Id);
            AllPresets.Add(builtIn);
        }

        foreach (var custom in _settings.CustomProfiles)
        {
            custom.IsCustom = true;
            custom.Category = DnsCategory.Custom;
            AllPresets.Add(custom);
            CustomProfiles.Add(custom);
        }

        ApplyPresetFilter();
    }

    private void ApplyPresetFilter()
    {
        FilteredPresets.Clear();
        var query = SearchQuery.Trim();

        var matches = AllPresets.Where(p =>
        {
            var categoryMatch = ActiveFilter switch
            {
                PresetFilterTab.Global => p.Category == DnsCategory.Global,
                PresetFilterTab.IranFriendly => p.Category == DnsCategory.IranFriendly,
                PresetFilterTab.Favorites => p.IsFavorite || p.IsCustom,
                _ => true
            };

            if (!categoryMatch) return false;
            if (string.IsNullOrEmpty(query)) return true;

            return p.Name.Contains(query, StringComparison.OrdinalIgnoreCase) ||
                   p.PrimaryIpv4.Contains(query, StringComparison.OrdinalIgnoreCase) ||
                   p.SecondaryIpv4.Contains(query, StringComparison.OrdinalIgnoreCase);
        });

        foreach (var preset in matches)
            FilteredPresets.Add(preset);
    }

    partial void OnSearchQueryChanged(string value) => ApplyPresetFilter();
    partial void OnActiveFilterChanged(PresetFilterTab value) => ApplyPresetFilter();

    partial void OnSelectedAdapterChanged(NetworkAdapterInfo? value)
    {
        EvaluateConnectionState();
        if (!_isInitializing && value is not null)
        {
            _settings.LastAdapterId = value.Id;
            _ = _settingsService.SaveSettingsAsync(_settings);
        }
    }

    partial void OnSelectedPresetChanged(DnsPreset? value)
    {
        if (!_isInitializing && value is not null)
        {
            _settings.LastPresetId = value.Id;
            _ = _settingsService.SaveSettingsAsync(_settings);
        }
    }

    partial void OnIsDarkThemeChanged(bool value)
    {
        ThemeChanged?.Invoke(this, value);
        if (_isInitializing) return;
        _settings.Theme = value ? AppThemeMode.Dark : AppThemeMode.Light;
        _ = _settingsService.SaveSettingsAsync(_settings);
    }

    partial void OnIsPersianLanguageChanged(bool value)
    {
        LanguageChanged?.Invoke(this, value);
        if (_isInitializing) return;
        _settings.Language = value ? AppLanguage.Persian : AppLanguage.English;
        _ = _settingsService.SaveSettingsAsync(_settings);
        EvaluateConnectionState();
    }

    partial void OnEnableDohChanged(bool value)
    {
        if (_isInitializing) return;
        _settings.EnableDoh = value;
        _ = _settingsService.SaveSettingsAsync(_settings);
        _logService.Info(value ? "Windows 11 DoH preference enabled." : "DoH disabled (standard UDP/53).");
    }

    partial void OnStartWithWindowsChanged(bool value)
    {
        if (_isInitializing) return;
        _settings.StartWithWindows = value;
        _settingsService.SetStartWithWindows(value);
        _ = _settingsService.SaveSettingsAsync(_settings);
        _logService.Info(value ? "Added Oracle to Windows startup." : "Removed Oracle from Windows startup.");
    }

    partial void OnStartMinimizedChanged(bool value)
    {
        if (_isInitializing) return;
        _settings.StartMinimized = value;
        _ = _settingsService.SaveSettingsAsync(_settings);
    }

    partial void OnAutoApplyLastDnsChanged(bool value)
    {
        if (_isInitializing) return;
        _settings.AutoApplyLastDns = value;
        _ = _settingsService.SaveSettingsAsync(_settings);
    }

    partial void OnCheckUpdatesOnLaunchChanged(bool value)
    {
        if (_isInitializing) return;
        _settings.CheckForUpdatesOnLaunch = value;
        _ = _settingsService.SaveSettingsAsync(_settings);
    }

    [RelayCommand]
    private void SetFilter(string filterName)
    {
        if (Enum.TryParse<PresetFilterTab>(filterName, out var parsed))
            ActiveFilter = parsed;
    }

    [RelayCommand]
    private void SetNavTab(string indexStr)
    {
        if (int.TryParse(indexStr, out var idx))
            ActiveNavIndex = idx;
    }

    [RelayCommand]
    public async Task RefreshAdaptersAsync()
    {
        try
        {
            var previousId = SelectedAdapter?.Id ?? _settings.LastAdapterId;
            var adapters = await _networkService.GetActiveAdaptersAsync();

            Adapters.Clear();
            foreach (var a in adapters)
                Adapters.Add(a);

            SelectedAdapter = Adapters.FirstOrDefault(a => a.Id == previousId) ?? Adapters.FirstOrDefault();
            EvaluateConnectionState();
        }
        catch (Exception ex)
        {
            _logService.Error($"Adapter discovery error: {ex.Message}");
        }
    }

    private void EvaluateConnectionState()
    {
        if (SelectedAdapter is null)
        {
            IsConnected = false;
            StatusBadgeText = IsPersianLanguage ? "کارت شبکه یافت نشد" : "NO ADAPTER";
            return;
        }

        if (SelectedAdapter.IsDhcpDns || SelectedAdapter.CurrentIpv4Dns.Count == 0)
        {
            IsConnected = false;
            StatusBadgeText = IsPersianLanguage ? "خودکار (DHCP)" : "AUTOMATIC (DHCP)";
        }
        else
        {
            IsConnected = true;
            var primary = SelectedAdapter.CurrentIpv4Dns[0];
            var matchingPreset = AllPresets.FirstOrDefault(p =>
                string.Equals(p.PrimaryIpv4, primary, StringComparison.OrdinalIgnoreCase));

            if (matchingPreset is not null)
            {
                SelectedPreset = matchingPreset;
                StatusBadgeText = IsPersianLanguage ? $"متصل · {matchingPreset.Name}" : $"CONNECTED · {matchingPreset.Name}";
            }
            else
            {
                StatusBadgeText = IsPersianLanguage ? $"فعال · {primary}" : $"ACTIVE · {primary}";
            }
        }

        SyncTrayMenu();
    }

    [RelayCommand]
    public async Task ToggleConnectionAsync()
    {
        if (IsBusy) return;
        if (IsConnected)
            await ResetToDhcpAsync();
        else
            await ApplySelectedDnsAsync();
    }

    [RelayCommand]
    public async Task ApplyPresetDirectlyAsync(DnsPreset? preset)
    {
        if (preset is null) return;
        SelectedPreset = preset;
        await ApplySelectedDnsAsync();
    }

    private async Task ApplySelectedDnsAsync()
    {
        if (SelectedAdapter is null)
        {
            _logService.Warning("No active network adapter selected.");
            return;
        }

        if (SelectedPreset is null)
        {
            _logService.Warning("Select a DNS preset first.");
            return;
        }

        IsBusy = true;
        try
        {
            var dohActive = EnableDoh && IsWindows11 && SelectedPreset.SupportsDoh;
            await _dnsService.ApplyDnsAsync(SelectedAdapter, SelectedPreset, dohActive);
            await RefreshAdaptersAsync();

            var dohSuffix = dohActive ? " (DoH)" : string.Empty;
            _logService.Success($"DNS set to {SelectedPreset.PrimaryIpv4}{dohSuffix}");
            _trayService.ShowBalloon("Oracle DNS", $"Connected to {SelectedPreset.Name} ({SelectedPreset.PrimaryIpv4})");
        }
        catch (Exception ex)
        {
            _logService.Error($"Failed to apply DNS: {ex.Message}");
        }
        finally
        {
            IsBusy = false;
        }
    }

    [RelayCommand]
    public async Task ResetToDhcpAsync()
    {
        if (SelectedAdapter is null || IsBusy) return;

        IsBusy = true;
        try
        {
            await _dnsService.ResetToDhcpAsync(SelectedAdapter);
            await RefreshAdaptersAsync();
            _logService.Success($"DNS reset to DHCP on {SelectedAdapter.Name}");
            _trayService.ShowBalloon("Oracle DNS", "Reset to automatic DHCP DNS.");
        }
        catch (Exception ex)
        {
            _logService.Error($"Failed to reset DNS: {ex.Message}");
        }
        finally
        {
            IsBusy = false;
        }
    }

    [RelayCommand]
    private async Task FlushDnsAsync()
    {
        if (IsBusy) return;
        IsBusy = true;
        try
        {
            await _dnsService.FlushDnsCacheAsync();
            _logService.Success("DNS resolver cache flushed");
        }
        catch (Exception ex)
        {
            _logService.Error($"Flush DNS failed: {ex.Message}");
        }
        finally
        {
            IsBusy = false;
        }
    }

    [RelayCommand]
    private async Task VerifyDnsLeakAsync()
    {
        if (SelectedAdapter is null || IsBusy) return;

        IsBusy = true;
        try
        {
            var result = await _dnsService.VerifyDnsConnectivityAsync(SelectedAdapter, SelectedPreset);
            if (result.IsResolved)
                _logService.Success(result.Summary);
            else
                _logService.Warning(result.Summary);
        }
        catch (Exception ex)
        {
            _logService.Error($"Verification error: {ex.Message}");
        }
        finally
        {
            IsBusy = false;
        }
    }

    [RelayCommand]
    private async Task FindFastestDnsAsync()
    {
        if (IsBenchmarking) return;

        IsBenchmarking = true;
        _logService.Info($"Benchmarking {AllPresets.Count} DNS servers...");
        try
        {
            var fastest = await _pingService.BenchmarkAllAsync(AllPresets);
            if (fastest is not null)
            {
                SelectedPreset = fastest;
                _logService.Success($"Fastest DNS: {fastest.Name} ({fastest.LatencyMs} ms)");
            }
            else
            {
                _logService.Warning("No DNS servers responded to ICMP ping.");
            }
        }
        catch (Exception ex)
        {
            _logService.Error($"Benchmark error: {ex.Message}");
        }
        finally
        {
            IsBenchmarking = false;
        }
    }

    [RelayCommand]
    private async Task PingSinglePresetAsync(DnsPreset? preset)
    {
        if (preset is null || preset.IsTesting) return;

        preset.IsTesting = true;
        try
        {
            var ms = await _pingService.PingDnsServerAsync(preset.PrimaryIpv4);
            preset.LatencyMs = ms;
            preset.IsReachable = ms.HasValue;
            _logService.Info(ms.HasValue
                ? $"Ping {preset.Name} ({preset.PrimaryIpv4}): {ms} ms"
                : $"Ping {preset.Name} ({preset.PrimaryIpv4}): Timeout");
        }
        finally
        {
            preset.IsTesting = false;
        }
    }

    [RelayCommand]
    private void ToggleFavorite(DnsPreset? preset)
    {
        if (preset is null) return;
        preset.IsFavorite = !preset.IsFavorite;

        if (preset.IsFavorite)
        {
            if (!_settings.FavoritePresetIds.Contains(preset.Id))
                _settings.FavoritePresetIds.Add(preset.Id);
        }
        else
        {
            _settings.FavoritePresetIds.Remove(preset.Id);
        }

        _ = _settingsService.SaveSettingsAsync(_settings);
        if (ActiveFilter == PresetFilterTab.Favorites)
            ApplyPresetFilter();
        SyncTrayMenu();
    }

    [RelayCommand]
    private void AddCustomProfile()
    {
        var vm = new ProfileEditorViewModel();
        var dialog = new ProfileEditorDialog(vm)
        {
            Owner = System.Windows.Application.Current.MainWindow
        };

        if (dialog.ShowDialog() == true && vm.Result is not null)
        {
            _settings.CustomProfiles.Add(vm.Result);
            _ = _settingsService.SaveSettingsAsync(_settings);
            RebuildPresetCatalog();
            SelectedPreset = AllPresets.FirstOrDefault(p => p.Id == vm.Result.Id);
            _logService.Success($"Saved profile '{vm.Result.Name}' ({vm.Result.PrimaryIpv4})");
            SyncTrayMenu();
        }
    }

    [RelayCommand]
    private void EditCustomProfile(DnsPreset? profile)
    {
        if (profile is null || !profile.IsCustom) return;

        var vm = new ProfileEditorViewModel(profile);
        var dialog = new ProfileEditorDialog(vm)
        {
            Owner = System.Windows.Application.Current.MainWindow
        };

        if (dialog.ShowDialog() == true && vm.Result is not null)
        {
            var idx = _settings.CustomProfiles.FindIndex(p => p.Id == profile.Id);
            if (idx >= 0)
                _settings.CustomProfiles[idx] = vm.Result;

            _ = _settingsService.SaveSettingsAsync(_settings);
            RebuildPresetCatalog();
            SelectedPreset = AllPresets.FirstOrDefault(p => p.Id == vm.Result.Id);
            _logService.Success($"Updated profile '{vm.Result.Name}'");
            SyncTrayMenu();
        }
    }

    [RelayCommand]
    private void DeleteCustomProfile(DnsPreset? profile)
    {
        if (profile is null || !profile.IsCustom) return;

        _settings.CustomProfiles.RemoveAll(p => p.Id == profile.Id);
        _ = _settingsService.SaveSettingsAsync(_settings);
        RebuildPresetCatalog();
        _logService.Info($"Deleted profile '{profile.Name}'");
        SyncTrayMenu();
    }

    [RelayCommand]
    private async Task ExportProfilesAsync()
    {
        var dialog = new Microsoft.Win32.SaveFileDialog
        {
            Filter = "JSON Files (*.json)|*.json",
            FileName = "oracle-dns-profiles.json"
        };

        if (dialog.ShowDialog() == true)
        {
            await _settingsService.ExportProfilesAsync(dialog.FileName, _settings.CustomProfiles);
            _logService.Success($"Exported {_settings.CustomProfiles.Count} profile(s) to JSON");
        }
    }

    [RelayCommand]
    private async Task ImportProfilesAsync()
    {
        var dialog = new Microsoft.Win32.OpenFileDialog
        {
            Filter = "JSON Files (*.json)|*.json"
        };

        if (dialog.ShowDialog() == true)
        {
            try
            {
                var imported = await _settingsService.ImportProfilesAsync(dialog.FileName);
                foreach (var p in imported)
                {
                    if (!_settings.CustomProfiles.Any(existing => existing.Id == p.Id))
                        _settings.CustomProfiles.Add(p);
                }

                await _settingsService.SaveSettingsAsync(_settings);
                RebuildPresetCatalog();
                _logService.Success($"Imported {imported.Count} valid profile(s)");
                SyncTrayMenu();
            }
            catch (Exception ex)
            {
                _logService.Error($"Import failed: {ex.Message}");
            }
        }
    }

    [RelayCommand]
    private async Task RestoreBackupAsync()
    {
        if (IsBusy) return;
        _backup ??= await _settingsService.LoadBackupAsync();
        if (_backup is null)
        {
            _logService.Warning("No initial DNS backup found.");
            return;
        }

        IsBusy = true;
        try
        {
            await _dnsService.RestoreBackupAsync(_backup, [.. Adapters]);
            await RefreshAdaptersAsync();
            _logService.Success("Restored original DNS backup settings");
        }
        catch (Exception ex)
        {
            _logService.Error($"Restore backup failed: {ex.Message}");
        }
        finally
        {
            IsBusy = false;
        }
    }

    [RelayCommand]
    private void CopyLogs()
    {
        try
        {
            var text = _logService.ExportAllText();
            if (!string.IsNullOrWhiteSpace(text))
            {
                System.Windows.Clipboard.SetText(text);
                _logService.Info("Logs copied to clipboard");
            }
        }
        catch (Exception ex)
        {
            _logService.Error($"Clipboard error: {ex.Message}");
        }
    }

    [RelayCommand]
    private async Task CheckForUpdatesAsync()
    {
        _logService.Info("Checking GitHub Releases...");
        var result = await _updateService.CheckForUpdatesAsync(AppVersion);
        if (result is null)
        {
            _logService.Warning("Unable to reach GitHub Releases.");
            return;
        }

        if (result.IsUpdateAvailable)
        {
            UpdateBannerText = $"Update v{result.LatestVersion} available";
            UpdateUrl = result.ReleaseUrl;
            _logService.Success($"New version available: v{result.LatestVersion}");
        }
        else
        {
            UpdateBannerText = string.Empty;
            _logService.Success($"Oracle v{AppVersion} is up to date");
        }
    }

    [RelayCommand]
    private void OpenReleaseUrl()
    {
        if (string.IsNullOrWhiteSpace(UpdateUrl)) return;
        Process.Start(new ProcessStartInfo(UpdateUrl) { UseShellExecute = true });
    }

    private async Task CheckForUpdatesSilentAsync()
    {
        var result = await _updateService.CheckForUpdatesAsync(AppVersion);
        if (result is { IsUpdateAvailable: true })
        {
            System.Windows.Application.Current?.Dispatcher.Invoke(() =>
            {
                UpdateBannerText = $"v{result.LatestVersion} available";
                UpdateUrl = result.ReleaseUrl;
                _logService.Info($"Update v{result.LatestVersion} available on GitHub.");
            });
        }
    }

    private void SyncTrayMenu()
    {
        var quick = AllPresets.Where(p => p.IsFavorite || p.IsCustom).Take(6);
        _trayService.UpdateState(IsConnected, SelectedPreset?.Name, quick);
    }
}
