using OracleDns.Models;

namespace OracleDns.Services;

public interface ILogService
{
    IReadOnlyList<LogEntry> Entries { get; }
    event EventHandler<LogEntry>? EntryAdded;
    void Log(LogLevel level, string message);
    void Info(string message) => Log(LogLevel.Info, message);
    void Success(string message) => Log(LogLevel.Success, message);
    void Warning(string message) => Log(LogLevel.Warning, message);
    void Error(string message) => Log(LogLevel.Error, message);
    string ExportAllText();
    void Clear();
    string LogFilePath { get; }
}

public interface INetworkService
{
    Task<IReadOnlyList<NetworkAdapterInfo>> GetActiveAdaptersAsync(CancellationToken ct = default);
    Task<NetworkAdapterInfo?> GetAdapterByIdAsync(string adapterId, CancellationToken ct = default);
}

public interface IDnsService
{
    bool IsAdministrator();
    bool IsWindows11OrNewer();
    Task ApplyDnsAsync(NetworkAdapterInfo adapter, DnsPreset preset, bool enableDoh, CancellationToken ct = default);
    Task ResetToDhcpAsync(NetworkAdapterInfo adapter, CancellationToken ct = default);
    Task FlushDnsCacheAsync(CancellationToken ct = default);
    Task<DnsBackup> CaptureBackupAsync(IReadOnlyList<NetworkAdapterInfo> adapters, CancellationToken ct = default);
    Task RestoreBackupAsync(DnsBackup backup, IReadOnlyList<NetworkAdapterInfo> adapters, CancellationToken ct = default);
    Task<DnsVerificationResult> VerifyDnsConnectivityAsync(NetworkAdapterInfo adapter, DnsPreset? expectedPreset, CancellationToken ct = default);
}

public sealed record DnsVerificationResult(
    bool IsResolved,
    string QueriedServer,
    string ResolvedAddress,
    long RoundtripMs,
    bool MatchesExpectedServer,
    string Summary);

public interface IPingService
{
    Task<long?> PingDnsServerAsync(string ipv4Address, int timeoutMs = 1800, CancellationToken ct = default);
    Task<DnsPreset?> BenchmarkAllAsync(IEnumerable<DnsPreset> presets, CancellationToken ct = default);
}

public interface ISettingsService
{
    string AppDataDirectory { get; }
    Task<AppSettings> LoadSettingsAsync(CancellationToken ct = default);
    Task SaveSettingsAsync(AppSettings settings, CancellationToken ct = default);
    Task<DnsBackup?> LoadBackupAsync(CancellationToken ct = default);
    Task SaveBackupAsync(DnsBackup backup, CancellationToken ct = default);
    Task ExportProfilesAsync(string filePath, IEnumerable<DnsPreset> profiles, CancellationToken ct = default);
    Task<IReadOnlyList<DnsPreset>> ImportProfilesAsync(string filePath, CancellationToken ct = default);
    void SetStartWithWindows(bool enabled);
}

public interface ITrayService : IDisposable
{
    void Initialize(Action onShowWindow, Action onToggleConnection, Action onExit, Action<DnsPreset> onQuickPreset);
    void UpdateState(bool isConnected, string? activePresetName, IEnumerable<DnsPreset> quickPresets);
    void ShowBalloon(string title, string message);
}

public sealed record UpdateCheckResult(
    bool IsUpdateAvailable,
    string LatestVersion,
    string ReleaseUrl,
    string? DownloadUrl = null,
    string? AssetName = null,
    bool IsInstallerAsset = false,
    string? StatusMessage = null);

public interface IUpdateService
{
    Task<UpdateCheckResult?> CheckForUpdatesAsync(string currentVersion, CancellationToken ct = default);
    Task<string> DownloadUpdateAsync(
        string downloadUrl,
        string fileName,
        IProgress<int>? progress = null,
        CancellationToken ct = default);
    void ApplyDownloadedUpdateAndRestart(string downloadedFilePath, bool isInstallerAsset);
}
