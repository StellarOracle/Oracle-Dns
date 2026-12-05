using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.Json;

namespace OracleDns.Services;

/// <summary>
/// Checks GitHub Releases for a newer Oracle DNS version when enabled by the user.
/// </summary>
public sealed class UpdateService : IUpdateService
{
    private const string LatestReleaseApi = "https://api.github.com/repos/oracle-dns/oracle/releases/latest";

    private static readonly HttpClient Client = CreateHttpClient();

    private static HttpClient CreateHttpClient()
    {
        var http = new HttpClient { Timeout = TimeSpan.FromSeconds(6) };
        http.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("OracleDns", "1.0.0"));
        http.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
        return http;
    }

    public async Task<UpdateCheckResult?> CheckForUpdatesAsync(string currentVersion, CancellationToken ct = default)
    {
        try
        {
            using var response = await Client.GetAsync(LatestReleaseApi, ct);
            if (!response.IsSuccessStatusCode)
                return null;

            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

            var tagName = doc.RootElement.TryGetProperty("tag_name", out var tagProp)
                ? tagProp.GetString()?.TrimStart('v', 'V') ?? currentVersion
                : currentVersion;

            var rawUrl = doc.RootElement.TryGetProperty("html_url", out var urlProp)
                ? urlProp.GetString()
                : null;

            var htmlUrl = DnsValidator.IsValidGitHubReleaseUrl(rawUrl)
                ? rawUrl!.Trim()
                : "https://github.com/oracle-dns/oracle/releases";

            var hasUpdate = Version.TryParse(tagName, out var latest) &&
                            Version.TryParse(currentVersion, out var current) &&
                            latest > current;

            return new UpdateCheckResult(hasUpdate, tagName, htmlUrl);
        }
        catch
        {
            return null;
        }
    }
}
