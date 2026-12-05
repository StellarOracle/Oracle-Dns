using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;

namespace OracleDns.Services;

/// <summary>
/// Pure validation and formatting helpers for IPv4, IPv6, DoH templates, and external release URLs.
/// </summary>
public static partial class DnsValidator
{
    public static bool IsValidIpv4(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return false;

        var trimmed = value.Trim();
        return IPAddress.TryParse(trimmed, out var ip) &&
               ip.AddressFamily == AddressFamily.InterNetwork &&
               StrictIpv4Regex().IsMatch(trimmed);
    }

    public static bool IsValidIpv6(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return false;

        return IPAddress.TryParse(value.Trim(), out var ip) &&
               ip.AddressFamily == AddressFamily.InterNetworkV6;
    }

    public static bool IsValidOptionalIpv4(string? value) =>
        string.IsNullOrWhiteSpace(value) || IsValidIpv4(value);

    public static bool IsValidOptionalIpv6(string? value) =>
        string.IsNullOrWhiteSpace(value) || IsValidIpv6(value);

    public static bool IsValidOptionalDohTemplate(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return true;

        var trimmed = value.Trim();
        if (trimmed.Length > 512 ||
            trimmed.Any(c => char.IsWhiteSpace(c) || c == '"' || c == '\'' || char.IsControl(c)))
        {
            return false;
        }

        return Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) &&
               uri.Scheme == Uri.UriSchemeHttps &&
               !string.IsNullOrWhiteSpace(uri.Host) &&
               uri.IsWellFormedOriginalString();
    }

    public static bool IsValidGitHubReleaseUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return false;

        var trimmed = value.Trim();
        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
            return false;

        return uri.Scheme == Uri.UriSchemeHttps &&
               (uri.Host.Equals("github.com", StringComparison.OrdinalIgnoreCase) ||
                uri.Host.EndsWith(".github.com", StringComparison.OrdinalIgnoreCase));
    }

    public static bool IsValidGitHubAssetUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return false;

        var trimmed = value.Trim();
        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri))
            return false;

        return uri.Scheme == Uri.UriSchemeHttps &&
               (uri.Host.Equals("github.com", StringComparison.OrdinalIgnoreCase) ||
                uri.Host.EndsWith(".github.com", StringComparison.OrdinalIgnoreCase) ||
                uri.Host.Equals("githubusercontent.com", StringComparison.OrdinalIgnoreCase) ||
                uri.Host.EndsWith(".githubusercontent.com", StringComparison.OrdinalIgnoreCase));
    }

    [GeneratedRegex(@"^(\d{1,3}\.){3}\d{1,3}$")]
    private static partial Regex StrictIpv4Regex();
}
