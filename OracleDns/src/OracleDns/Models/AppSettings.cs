namespace OracleDns.Models;

public enum AppThemeMode
{
    Dark,
    Light
}

public enum AppLanguage
{
    English,
    Persian
}

/// <summary>
/// Persisted user preferences and custom DNS profiles stored in %AppData%\OracleDns\settings.json.
/// </summary>
public sealed class AppSettings
{
    public AppThemeMode Theme { get; set; } = AppThemeMode.Dark;
    public AppLanguage Language { get; set; } = AppLanguage.English;
    public bool StartWithWindows { get; set; }
    public bool StartMinimized { get; set; }
    public bool MinimizeToTray { get; set; } = true;
    public bool AutoApplyLastDns { get; set; }
    public bool EnableDoh { get; set; }
    public bool CheckForUpdatesOnLaunch { get; set; } = true;
    public string? LastAdapterId { get; set; }
    public string? LastPresetId { get; set; }
    public List<DnsPreset> CustomProfiles { get; set; } = [];
    public List<string> FavoritePresetIds { get; set; } = ["cloudflare", "shecan"];
}
