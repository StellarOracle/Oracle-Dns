using System.Net.NetworkInformation;

namespace OracleDns.Models;

/// <summary>
/// Snapshot of a Windows network adapter and its active IP/DNS configuration.
/// </summary>
public sealed class NetworkAdapterInfo
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public NetworkInterfaceType InterfaceType { get; init; }
    public OperationalStatus Status { get; init; }
    public string Ipv4Address { get; init; } = "—";
    public string Ipv6Address { get; init; } = "—";
    public IReadOnlyList<string> CurrentIpv4Dns { get; init; } = [];
    public IReadOnlyList<string> CurrentIpv6Dns { get; init; } = [];
    public bool IsDhcpDns { get; init; } = true;
    public int InterfaceIndex { get; init; }

    public string AdapterKindLabel => InterfaceType switch
    {
        NetworkInterfaceType.Wireless80211 => "Wi-Fi",
        NetworkInterfaceType.Ethernet or NetworkInterfaceType.GigabitEthernet => "Ethernet",
        _ => InterfaceType.ToString()
    };

    public string PrimaryIpv4DnsDisplay => CurrentIpv4Dns.Count > 0 ? CurrentIpv4Dns[0] : "Auto (DHCP)";
    public string SecondaryIpv4DnsDisplay => CurrentIpv4Dns.Count > 1 ? CurrentIpv4Dns[1] : "—";
    public string PrimaryIpv6DnsDisplay => CurrentIpv6Dns.Count > 0 ? CurrentIpv6Dns[0] : "Auto (DHCP)";
    public string SecondaryIpv6DnsDisplay => CurrentIpv6Dns.Count > 1 ? CurrentIpv6Dns[1] : "—";

    public string DisplayLabel => $"{Name} · {AdapterKindLabel} ({Ipv4Address})";
}
