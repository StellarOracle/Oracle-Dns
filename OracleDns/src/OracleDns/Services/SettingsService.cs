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
            return await JsonSerializer.DeserializeAsync<AppSettings>(fs, JsonOptions, ct) ?? new AppSettings();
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

        foreach (var profile in imported)
        {
            if (string.IsNullOrWhiteSpace(profile.Id))
                profile.Id = Guid.NewGuid().ToString("N");

            profile.IsCustom = true;
            profile.Category = DnsCategory.Custom;
            if (string.IsNullOrWhiteSpace(profile.BadgeText))
                profile.BadgeText = "CUS";
        }

        return imported.Where(p => DnsValidator.IsValidIpv4(p.PrimaryIpv4)).ToList();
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
