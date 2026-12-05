using System.Windows;
using OracleDns.Services;
using OracleDns.ViewModels;
using OracleDns.Views;

namespace OracleDns;

public partial class App : System.Windows.Application
{
    private ITrayService? _trayService;
    private MainWindow? _mainWindow;
    private MainViewModel? _mainViewModel;
    private bool _isExiting;

    protected override async void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);

        var dnsService = new DnsService();
        if (!dnsService.IsAdministrator())
        {
            System.Windows.MessageBox.Show(
                "Oracle requires Administrator privileges to modify Windows network adapter DNS settings.\n\n" +
                "Elevation was denied or unavailable. Please right-click Oracle.exe and select 'Run as administrator'.",
                "Oracle DNS — Administrator Privileges Required",
                MessageBoxButton.OK,
                MessageBoxImage.Warning);
            Shutdown(1);
            return;
        }

        var settingsService = new SettingsService();
        var logService = new LogService(settingsService.AppDataDirectory);
        var networkService = new NetworkService();
        var pingService = new PingService();
        var updateService = new UpdateService();
        _trayService = new TrayService();

        _mainViewModel = new MainViewModel(
            networkService,
            dnsService,
            pingService,
            settingsService,
            _trayService,
            updateService,
            logService);

        _mainViewModel.ThemeChanged += (_, isDark) => ApplyTheme(isDark);
        _mainViewModel.LanguageChanged += (_, isPersian) => ApplyLanguage(isPersian);

        _mainWindow = new MainWindow(_mainViewModel, () => _isExiting);
        MainWindow = _mainWindow;

        _trayService.Initialize(
            onShowWindow: ShowMainWindow,
            onToggleConnection: () => _ = _mainViewModel.ToggleConnectionAsync(),
            onExit: ExitApplication,
            onQuickPreset: preset => _ = _mainViewModel.ApplyPresetDirectlyAsync(preset));

        await _mainViewModel.InitializeAsync();

        var startMinimized = e.Args.Any(a => a.Equals("--minimized", StringComparison.OrdinalIgnoreCase))
                             || _mainViewModel.StartMinimized;

        if (!startMinimized)
        {
            _mainWindow.Show();
        }
    }

    private void ShowMainWindow()
    {
        if (_mainWindow is null) return;
        if (!_mainWindow.IsVisible)
            _mainWindow.Show();

        if (_mainWindow.WindowState == WindowState.Minimized)
            _mainWindow.WindowState = WindowState.Normal;

        _mainWindow.Activate();
    }

    public void ExitApplication()
    {
        _isExiting = true;
        _trayService?.Dispose();
        _mainWindow?.Close();
        Shutdown(0);
    }

    private void ApplyTheme(bool isDark)
    {
        var themeUri = new Uri(
            isDark ? "Resources/Themes/DarkTheme.xaml" : "Resources/Themes/LightTheme.xaml",
            UriKind.Relative);
        ReplaceMergedDictionary(0, themeUri);
    }

    private void ApplyLanguage(bool isPersian)
    {
        var langUri = new Uri(
            isPersian ? "Resources/Localization/Strings.fa.xaml" : "Resources/Localization/Strings.en.xaml",
            UriKind.Relative);
        ReplaceMergedDictionary(1, langUri);
    }

    private void ReplaceMergedDictionary(int index, Uri sourceUri)
    {
        var merged = Resources.MergedDictionaries;
        var dict = new ResourceDictionary { Source = sourceUri };
        if (merged.Count > index)
            merged[index] = dict;
        else
            merged.Add(dict);
    }

    protected override void OnExit(ExitEventArgs e)
    {
        _trayService?.Dispose();
        base.OnExit(e);
    }
}
