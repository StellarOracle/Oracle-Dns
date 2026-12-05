using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.Json;

namespace OracleDns.Services;

/// <summary>
/// Checks GitHub Releases (StellarOracle/Oracle-Dns) and downloads/applies updates in-app.
/// </summary>
public sealed class UpdateService : IUpdateService
{
    private const string RepoOwner = "StellarOracle";
    private const string RepoName = "Oracle-Dns";
    private const string LatestReleaseApi = $"https://api.github.com/repos/{RepoOwner}/{RepoName}/releases/latest";
    private const string ReleasesListApi = $"https://api.github.com/repos/{RepoOwner}/{RepoName}/releases?per_page=1";
    private const string FallbackReleasesPage = $"https://github.com/{RepoOwner}/{RepoName}/releases";

    private static readonly HttpClient Client = CreateHttpClient(TimeSpan.FromSeconds(8));
    private static readonly HttpClient DownloadClient = CreateHttpClient(TimeSpan.FromMinutes(5));

    private static HttpClient CreateHttpClient(TimeSpan timeout)
    {
        var http = new HttpClient { Timeout = timeout };
        http.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("OracleDns", "1.0.0"));
        http.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
        return http;
    }

    public async Task<UpdateCheckResult?> CheckForUpdatesAsync(string currentVersion, CancellationToken ct = default)
    {
        try
        {
            using var response = await Client.GetAsync(LatestReleaseApi, ct);

            if (response.StatusCode == HttpStatusCode.NotFound)
            {
                using var listResponse = await Client.GetAsync(ReleasesListApi, ct);
                if (!listResponse.IsSuccessStatusCode)
                    return null;

                await using var listStream = await listResponse.Content.ReadAsStreamAsync(ct);
                using var listDoc = await JsonDocument.ParseAsync(listStream, cancellationToken: ct);
                if (listDoc.RootElement.ValueKind != JsonValueKind.Array || listDoc.RootElement.GetArrayLength() == 0)
                {
                    return new UpdateCheckResult(
                        false,
                        currentVersion,
                        FallbackReleasesPage,
                        StatusMessage: "No releases published on GitHub yet.");
                }

                return ParseReleaseElement(listDoc.RootElement[0], currentVersion);
            }

            if (!response.IsSuccessStatusCode)
                return null;

            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
            return ParseReleaseElement(doc.RootElement, currentVersion);
        }
        catch
        {
            return null;
        }
    }

    public async Task<string> DownloadUpdateAsync(
        string downloadUrl,
        string fileName,
        IProgress<int>? progress = null,
        CancellationToken ct = default)
    {
        if (!DnsValidator.IsValidGitHubAssetUrl(downloadUrl))
            throw new InvalidOperationException("Update download URL must be a valid HTTPS GitHub URL.");

        var safeFileName = Path.GetFileName(fileName);
        if (string.IsNullOrWhiteSpace(safeFileName) ||
            !safeFileName.EndsWith(".exe", StringComparison.OrdinalIgnoreCase))
        {
            safeFileName = "OracleUpdate.exe";
        }

        var updatesDir = Path.Combine(Path.GetTempPath(), "OracleDns-Updates");
        Directory.CreateDirectory(updatesDir);

        var targetPath = Path.Combine(updatesDir, safeFileName);
        var partPath = targetPath + ".part";

        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, downloadUrl.Trim());
            request.Headers.Accept.Clear();
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/octet-stream"));

            using var response = await DownloadClient.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            response.EnsureSuccessStatusCode();

            var finalUri = response.RequestMessage?.RequestUri?.ToString();
            if (!DnsValidator.IsValidGitHubAssetUrl(finalUri))
                throw new InvalidOperationException("Redirected download URL is not a trusted GitHub domain.");

            var totalBytes = response.Content.Headers.ContentLength ?? -1L;
            await using var contentStream = await response.Content.ReadAsStreamAsync(ct);
            await using (var fileStream = new FileStream(partPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
            {
                var buffer = new byte[81920];
                long totalRead = 0;
                var lastReported = -1;
                int bytesRead;

                while ((bytesRead = await contentStream.ReadAsync(buffer, ct)) > 0)
                {
                    await fileStream.WriteAsync(buffer.AsMemory(0, bytesRead), ct);
                    totalRead += bytesRead;

                    if (totalBytes > 0)
                    {
                        var pct = (int)Math.Clamp(totalRead * 100L / totalBytes, 0, 100);
                        if (pct != lastReported)
                        {
                            lastReported = pct;
                            progress?.Report(pct);
                        }
                    }
                }
            }

            var info = new FileInfo(partPath);
            if (!info.Exists || info.Length < 1024)
                throw new InvalidDataException("Downloaded update file is incomplete or invalid.");

            var header = new byte[2];
            using (var checkStream = File.OpenRead(partPath))
            {
                if (checkStream.Read(header, 0, header.Length) < 2 || header[0] != 0x4D || header[1] != 0x5A)
                    throw new InvalidDataException("Downloaded file is not a valid Windows executable.");
            }

            File.Move(partPath, targetPath, overwrite: true);
            progress?.Report(100);
            return targetPath;
        }
        catch
        {
            try
            {
                if (File.Exists(partPath))
                    File.Delete(partPath);
            }
            catch
            {
                // Ignore temp cleanup failures
            }
            throw;
        }
    }

    public void ApplyDownloadedUpdateAndRestart(string downloadedFilePath, bool isInstallerAsset)
    {
        if (!File.Exists(downloadedFilePath))
            throw new FileNotFoundException("Downloaded update file was not found.", downloadedFilePath);

        if (isInstallerAsset)
        {
            Process.Start(new ProcessStartInfo(downloadedFilePath)
            {
                UseShellExecute = true,
                Arguments = "/SILENT /CLOSEAPPLICATIONS /RESTARTAPPLICATIONS"
            });

            System.Windows.Application.Current?.Shutdown();
            return;
        }

        var currentExePath = Environment.ProcessPath;
        if (string.IsNullOrWhiteSpace(currentExePath) ||
            !currentExePath.EndsWith(".exe", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Cannot locate current executable path for self-update.");
        }

        var updatesDir = Path.GetDirectoryName(downloadedFilePath) ?? Path.GetTempPath();
        var scriptPath = Path.Combine(updatesDir, "apply-oracle-update.cmd");
        var pid = Environment.ProcessId;

        var script =
            $"""
            @echo off
            setlocal
            set "PID={pid}"
            set "SRC={downloadedFilePath}"
            set "DST={currentExePath}"
            for /L %%i in (1,1,20) do (
              tasklist /FI "PID eq %PID%" 2>nul | find "%PID%" >nul
              if errorlevel 1 goto replace
              ping -n 2 127.0.0.1 >nul
            )
            :replace
            copy /y "%SRC%" "%DST%" >nul
            if errorlevel 1 (
              ping -n 2 127.0.0.1 >nul
              copy /y "%SRC%" "%DST%" >nul
            )
            if not errorlevel 1 (
              del /f /q "%SRC%" >nul 2>&1
              start "" "%DST%"
            )
            (goto) 2>nul & del "%~f0"
            """;

        File.WriteAllText(scriptPath, script);
        Process.Start(new ProcessStartInfo("cmd.exe", $"/c \"{scriptPath}\"")
        {
            UseShellExecute = false,
            CreateNoWindow = true,
            WindowStyle = ProcessWindowStyle.Hidden
        });

        System.Windows.Application.Current?.Shutdown();
    }

    private static UpdateCheckResult ParseReleaseElement(JsonElement releaseEl, string currentVersion)
    {
        var rawTag = releaseEl.TryGetProperty("tag_name", out var tagProp)
            ? tagProp.GetString()?.TrimStart('v', 'V').Trim() ?? currentVersion
            : currentVersion;

        var rawUrl = releaseEl.TryGetProperty("html_url", out var urlProp)
            ? urlProp.GetString()
            : null;

        var htmlUrl = DnsValidator.IsValidGitHubReleaseUrl(rawUrl)
            ? rawUrl!.Trim()
            : FallbackReleasesPage;

        string? installerUrl = null;
        string? installerName = null;
        string? portableUrl = null;
        string? portableName = null;

        if (releaseEl.TryGetProperty("assets", out var assetsProp) && assetsProp.ValueKind == JsonValueKind.Array)
        {
            foreach (var asset in assetsProp.EnumerateArray())
            {
                var name = asset.TryGetProperty("name", out var nameProp) ? nameProp.GetString() : null;
                var url = asset.TryGetProperty("browser_download_url", out var dlProp) ? dlProp.GetString() : null;

                if (string.IsNullOrWhiteSpace(name) || !DnsValidator.IsValidGitHubAssetUrl(url))
                    continue;

                if (name.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) &&
                    name.Contains("Setup", StringComparison.OrdinalIgnoreCase))
                {
                    installerUrl ??= url!.Trim();
                    installerName ??= name.Trim();
                }
                else if (name.Equals("Oracle.exe", StringComparison.OrdinalIgnoreCase))
                {
                    portableUrl ??= url!.Trim();
                    portableName ??= name.Trim();
                }
            }
        }

        string? selectedUrl = null;
        string? selectedName = null;
        var isInstaller = false;

        if (IsInstalledBuild() && installerUrl is not null)
        {
            selectedUrl = installerUrl;
            selectedName = installerName;
            isInstaller = true;
        }
        else if (portableUrl is not null)
        {
            selectedUrl = portableUrl;
            selectedName = portableName;
            isInstaller = false;
        }
        else if (installerUrl is not null)
        {
            selectedUrl = installerUrl;
            selectedName = installerName;
            isInstaller = true;
        }

        var hasUpdate = TryParseNumericVersion(rawTag, out var latest) &&
                        TryParseNumericVersion(currentVersion, out var current) &&
                        latest > current;

        return new UpdateCheckResult(hasUpdate, rawTag, htmlUrl, selectedUrl, selectedName, isInstaller);
    }

    private static bool TryParseNumericVersion(string? raw, out Version? version)
    {
        version = null;
        if (string.IsNullOrWhiteSpace(raw))
            return false;

        var clean = raw.Trim().TrimStart('v', 'V');
        var dashIdx = clean.IndexOf('-');
        if (dashIdx >= 0)
            clean = clean[..dashIdx];

        return Version.TryParse(clean, out version);
    }

    private static bool IsInstalledBuild()
    {
        var baseDir = AppContext.BaseDirectory;
        if (File.Exists(Path.Combine(baseDir, "unins000.exe")))
            return true;

        var programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        var programFilesX86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);

        return (!string.IsNullOrEmpty(programFiles) && baseDir.StartsWith(programFiles, StringComparison.OrdinalIgnoreCase)) ||
               (!string.IsNullOrEmpty(programFilesX86) && baseDir.StartsWith(programFilesX86, StringComparison.OrdinalIgnoreCase));
    }
}
