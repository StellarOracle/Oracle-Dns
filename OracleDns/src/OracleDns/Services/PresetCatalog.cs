using OracleDns.Models;

namespace OracleDns.Services;

/// <summary>
/// Provides the built-in catalog of global and Iran-friendly DNS servers.
/// </summary>
public static class PresetCatalog
{
    public static IReadOnlyList<DnsPreset> GetBuiltInPresets() =>
    [
        new DnsPreset
        {
            Id = "cloudflare",
            Name = "Cloudflare",
            Subtitle = "Fast privacy-first global DNS",
            PrimaryIpv4 = "1.1.1.1",
            SecondaryIpv4 = "1.0.0.1",
            PrimaryIpv6 = "2606:4700:4700::1111",
            SecondaryIpv6 = "2606:4700:4700::1001",
            DohTemplate = "https://cloudflare-dns.com/dns-query",
            Category = DnsCategory.Global,
            BadgeText = "CF",
            AccentHex = "#F59E0B"
        },
        new DnsPreset
        {
            Id = "google",
            Name = "Google Public DNS",
            Subtitle = "Reliable worldwide anycast DNS",
            PrimaryIpv4 = "8.8.8.8",
            SecondaryIpv4 = "8.8.4.4",
            PrimaryIpv6 = "2001:4860:4860::8888",
            SecondaryIpv6 = "2001:4860:4860::8844",
            DohTemplate = "https://dns.google/dns-query",
            Category = DnsCategory.Global,
            BadgeText = "GG",
            AccentHex = "#38BDF8"
        },
        new DnsPreset
        {
            Id = "quad9",
            Name = "Quad9",
            Subtitle = "Malware-blocking security DNS",
            PrimaryIpv4 = "9.9.9.9",
            SecondaryIpv4 = "149.112.112.112",
            PrimaryIpv6 = "2620:fe::fe",
            SecondaryIpv6 = "2620:fe::9",
            DohTemplate = "https://dns.quad9.net/dns-query",
            Category = DnsCategory.Global,
            BadgeText = "Q9",
            AccentHex = "#60A5FA"
        },
        new DnsPreset
        {
            Id = "opendns",
            Name = "OpenDNS",
            Subtitle = "Cisco phishing & threat shield",
            PrimaryIpv4 = "208.67.222.222",
            SecondaryIpv4 = "208.67.220.220",
            PrimaryIpv6 = "2620:119:35::35",
            SecondaryIpv6 = "2620:119:53::53",
            DohTemplate = "https://doh.opendns.com/dns-query",
            Category = DnsCategory.Global,
            BadgeText = "OD",
            AccentHex = "#FB923C"
        },
        new DnsPreset
        {
            Id = "adguard",
            Name = "AdGuard DNS",
            Subtitle = "Ad, tracker & telemetry blocking",
            PrimaryIpv4 = "94.140.14.14",
            SecondaryIpv4 = "94.140.15.15",
            PrimaryIpv6 = "2a10:50c0::ad1:ff",
            SecondaryIpv6 = "2a10:50c0::ad2:ff",
            DohTemplate = "https://dns.adguard-dns.com/dns-query",
            Category = DnsCategory.Global,
            BadgeText = "AG",
            AccentHex = "#34D399"
        },
        new DnsPreset
        {
            Id = "cleanbrowsing",
            Name = "CleanBrowsing",
            Subtitle = "Security & malicious domain filter",
            PrimaryIpv4 = "185.228.168.9",
            SecondaryIpv4 = "185.228.169.9",
            PrimaryIpv6 = "2a0d:2a00:1::2",
            SecondaryIpv6 = "2a0d:2a00:2::2",
            DohTemplate = "https://doh.cleanbrowsing.org/doh/security-filter/",
            Category = DnsCategory.Global,
            BadgeText = "CB",
            AccentHex = "#2DD4BF"
        },
        new DnsPreset
        {
            Id = "comodo",
            Name = "Comodo Secure",
            Subtitle = "Endpoint & malware DNS shield",
            PrimaryIpv4 = "8.26.56.26",
            SecondaryIpv4 = "8.20.247.20",
            Category = DnsCategory.Global,
            BadgeText = "CM",
            AccentHex = "#F87171"
        },
        new DnsPreset
        {
            Id = "shecan",
            Name = "Shecan",
            Subtitle = "Anti-sanction developer & cloud DNS",
            PrimaryIpv4 = "178.22.122.100",
            SecondaryIpv4 = "185.51.200.2",
            DohTemplate = "https://free.shecan.ir/dns-query",
            Category = DnsCategory.IranFriendly,
            BadgeText = "SH",
            AccentHex = "#22D3EE"
        },
        new DnsPreset
        {
            Id = "403online",
            Name = "403.online",
            Subtitle = "Developer tools & sanction bypass",
            PrimaryIpv4 = "10.202.10.202",
            SecondaryIpv4 = "10.202.10.102",
            Category = DnsCategory.IranFriendly,
            BadgeText = "403",
            AccentHex = "#A78BFA"
        },
        new DnsPreset
        {
            Id = "electro",
            Name = "Electro",
            Subtitle = "Low-latency gaming & app resolver",
            PrimaryIpv4 = "78.157.42.100",
            SecondaryIpv4 = "78.157.42.101",
            Category = DnsCategory.IranFriendly,
            BadgeText = "EL",
            AccentHex = "#38BDF8"
        },
        new DnsPreset
        {
            Id = "radargame",
            Name = "Radar Game",
            Subtitle = "Optimized routing for online gaming",
            PrimaryIpv4 = "10.202.10.10",
            SecondaryIpv4 = "10.202.10.11",
            Category = DnsCategory.IranFriendly,
            BadgeText = "RG",
            AccentHex = "#4ADE80"
        },
        new DnsPreset
        {
            Id = "begzar",
            Name = "Begzar",
            Subtitle = "High-availability sanction bypass",
            PrimaryIpv4 = "185.55.226.26",
            SecondaryIpv4 = "185.55.225.25",
            Category = DnsCategory.IranFriendly,
            BadgeText = "BG",
            AccentHex = "#22D3EE"
        },
        new DnsPreset
        {
            Id = "pishgaman",
            Name = "Pishgaman",
            Subtitle = "Domestic ISP backbone DNS",
            PrimaryIpv4 = "5.202.100.100",
            SecondaryIpv4 = "5.202.100.101",
            Category = DnsCategory.IranFriendly,
            BadgeText = "PG",
            AccentHex = "#818CF8"
        }
    ];
}
