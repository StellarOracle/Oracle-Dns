using System.IO;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Win32;
using OracleDns.Models;

namespace OracleDns.Services;

/// <summary>
/// Persists AppSettings, initial DNS backup, JSON profile import/export, and Windows startup registration.
/// </summary>
public sealed class SettingsService : ISettingsService
{
    private const string StartupRegistryKey = @"SOFTWARE\Microsoft\Windows\CurrentVersion\Run";
    private const string StartupValueName = "OracleDns";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };

    public string AppDataDirectory { get; }
    private string SettingsPath => Path.Combine(AppDataDirectory, "settings.json");
    private string BackupPath => Path.Combine(AppDataDirectory, "backup.json");

    public SettingsService(string? customDirectory = null)
    {
        AppDataDirectory = customDirectory ?? Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "OracleDns");
        Directory.CreateDirectory(AppDataDirectory);
    }

    public async Task<AppSettings> LoadSettingsAsync(CancellationToken ct = default)
    {
        if (!File.Exists(SettingsPath))
            return new AppSettings();

        try
        {
            await using var fs = File.OpenRead(SettingsPath);
            var settings = await JsonSerializer.DeserializeAsync<AppSettings>(fs, JsonOptions, ct) ?? new AppSettings();
            settings.CustomProfiles = SanitizeCustomProfiles(settings.CustomProfiles);
            return settings;
        }
        catch
        {
            return new AppSettings();
        }
    }

    public async Task SaveSettingsAsync(AppSettings settings, CancellationToken ct = default)
    {
        await using var fs = File.Create(SettingsPath);
        await JsonSerializer.SerializeAsync(fs, settings, JsonOptions, ct);
    }

    public async Task<DnsBackup?> LoadBackupAsync(CancellationToken ct = default)
    {
        if (!File.Exists(BackupPath))
            return null;

        try
        {
            await using var fs = File.OpenRead(BackupPath);
            return await JsonSerializer.DeserializeAsync<DnsBackup>(fs, JsonOptions, ct);
        }
        catch
        {
            return null;
        }
    }

    public async Task SaveBackupAsync(DnsBackup backup, CancellationToken ct = default)
    {
        await using var fs = File.Create(BackupPath);
        await JsonSerializer.SerializeAsync(fs, backup, JsonOptions, ct);
    }

    public async Task ExportProfilesAsync(string filePath, IEnumerable<DnsPreset> profiles, CancellationToken ct = default)
    {
        await using var fs = File.Create(filePath);
        await JsonSerializer.SerializeAsync(fs, profiles.ToList(), JsonOptions, ct);
    }

    public async Task<IReadOnlyList<DnsPreset>> ImportProfilesAsync(string filePath, CancellationToken ct = default)
    {
        await using var fs = File.OpenRead(filePath);
        var imported = await JsonSerializer.DeserializeAsync<List<DnsPreset>>(fs, JsonOptions, ct) ?? [];
        return SanitizeCustomProfiles(imported);
    }

    private static List<DnsPreset> SanitizeCustomProfiles(IEnumerable<DnsPreset>? rawProfiles)
    {
        if (rawProfiles is null)
            return [];

        var valid = new List<DnsPreset>();
        foreach (var profile in rawProfiles)
        {
            if (profile is null)
                continue;

            var primaryIpv4 = profile.PrimaryIpv4?.Trim() ?? string.Empty;
            var secondaryIpv4 = profile.SecondaryIpv4?.Trim() ?? string.Empty;
            var primaryIpv6 = profile.PrimaryIpv6?.Trim() ?? string.Empty;
            var secondaryIpv6 = profile.SecondaryIpv6?.Trim() ?? string.Empty;
            var dohTemplate = profile.DohTemplate?.Trim() ?? string.Empty;

            if (!DnsValidator.IsValidIpv4(primaryIpv4) ||
                !DnsValidator.IsValidOptionalIpv4(secondaryIpv4) ||
                !DnsValidator.IsValidOptionalIpv6(primaryIpv6) ||
                !DnsValidator.IsValidOptionalIpv6(secondaryIpv6) ||
                !DnsValidator.IsValidOptionalDohTemplate(dohTemplate))
            {
                continue;
            }

            var cleanName = (profile.Name ?? string.Empty).Trim();
            if (cleanName.Length == 0)
                cleanName = "Imported DNS";
            else if (cleanName.Length > 64)
                cleanName = cleanName[..64];

            profile.Id = string.IsNullOrWhiteSpace(profile.Id)
                ? Guid.NewGuid().ToString("N")
                : profile.Id.Trim();
            profile.Name = cleanName;
            profile.PrimaryIpv4 = primaryIpv4;
            profile.SecondaryIpv4 = secondaryIpv4;
            profile.PrimaryIpv6 = primaryIpv6;
            profile.SecondaryIpv6 = secondaryIpv6;
            profile.DohTemplate = dohTemplate;
            profile.IsCustom = true;
            profile.Category = DnsCategory.Custom;
            profile.BadgeText = cleanName.Length >= 2 ? cleanName[..2].ToUpperInvariant() : "DN";
            valid.Add(profile);
        }

        return valid;
    }

    public void SetStartWithWindows(bool enabled)
    {
        try
        {
            using var key = Registry.CurrentUser.OpenSubKey(StartupRegistryKey, writable: true);
            if (key is null) return;

            if (enabled)
            {
                var exePath = Environment.ProcessPath;
                if (!string.IsNullOrWhiteSpace(exePath))
                    key.SetValue(StartupValueName, $"\"{exePath}\" --minimized");
            }
            else
            {
                key.DeleteValue(StartupValueName, throwOnMissingValue: false);
            }
        }
        catch
        {
            // Registry write may fail under restricted group policies; caller logs state.
        }
    }
}
