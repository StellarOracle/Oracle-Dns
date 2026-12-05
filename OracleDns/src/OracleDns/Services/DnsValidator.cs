using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;

namespace OracleDns.Services;

/// <summary>
/// Pure validation and formatting helpers for IPv4, IPv6, and DoH template inputs.
/// </summary>
public static partial class DnsValidator
{
    public static bool IsValidIpv4(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return false;

        return IPAddress.TryParse(value.Trim(), out var ip) &&
               ip.AddressFamily == AddressFamily.InterNetwork &&
               StrictIpv4Regex().IsMatch(value.Trim());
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

        return Uri.TryCreate(value.Trim(), UriKind.Absolute, out var uri) &&
               uri.Scheme == Uri.UriSchemeHttps;
    }

    [GeneratedRegex(@"^(\d{1,3}\.){3}\d{1,3}$")]
    private static partial Regex StrictIpv4Regex();
}
