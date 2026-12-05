namespace OracleDns.Models;

/// <summary>
/// Stores original DNS configuration for each network adapter captured on first run.
/// </summary>
public sealed class DnsBackup
{
    public DateTime CapturedAtUtc { get; set; } = DateTime.UtcNow;
    public Dictionary<string, AdapterDnsBackupEntry> Adapters { get; set; } = new();
}

public sealed class AdapterDnsBackupEntry
{
    public string AdapterId { get; set; } = string.Empty;
    public string AdapterName { get; set; } = string.Empty;
    public bool WasDhcpIpv4 { get; set; } = true;
    public List<string> Ipv4Dns { get; set; } = [];
    public bool WasDhcpIpv6 { get; set; } = true;
    public List<string> Ipv6Dns { get; set; } = [];
}
