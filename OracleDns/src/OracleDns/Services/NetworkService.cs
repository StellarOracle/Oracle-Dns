using System.Net.NetworkInformation;
using System.Net.Sockets;
using Microsoft.Win32;
using OracleDns.Models;

namespace OracleDns.Services;

/// <summary>
/// Discovers active Windows network adapters (Wi-Fi, Ethernet) and reads live IPv4/IPv6 DNS configuration.
/// </summary>
public sealed class NetworkService : INetworkService
{
    public Task<IReadOnlyList<NetworkAdapterInfo>> GetActiveAdaptersAsync(CancellationToken ct = default)
    {
        return Task.Run<IReadOnlyList<NetworkAdapterInfo>>(() =>
        {
            ct.ThrowIfCancellationRequested();

            var adapters = new List<NetworkAdapterInfo>();

            foreach (var nic in NetworkInterface.GetAllNetworkInterfaces())
            {
                if (nic.OperationalStatus != OperationalStatus.Up)
                    continue;

                if (nic.NetworkInterfaceType is NetworkInterfaceType.Loopback or NetworkInterfaceType.Tunnel)
                    continue;

                var descLower = nic.Description.ToLowerInvariant();
                if (descLower.Contains("virtual") && !descLower.Contains("hyper-v"))
                {
                    // Skip inactive/auxiliary virtual adapters unless they are primary gateways
                }

                var props = nic.GetIPProperties();
                var ipv4Addr = props.UnicastAddresses
                    .FirstOrDefault(u => u.Address.AddressFamily == AddressFamily.InterNetwork)?.Address.ToString() ?? "—";
                var ipv6Addr = props.UnicastAddresses
                    .FirstOrDefault(u => u.Address.AddressFamily == AddressFamily.InterNetworkV6 && !u.Address.IsIPv6LinkLocal)?
                    .Address.ToString() ?? "—";

                var ipv4Dns = props.DnsAddresses
                    .Where(a => a.AddressFamily == AddressFamily.InterNetwork)
                    .Select(a => a.ToString())
                    .ToList();

                var ipv6Dns = props.DnsAddresses
                    .Where(a => a.AddressFamily == AddressFamily.InterNetworkV6 && !IsSiteLocalFec0(a.ToString()))
                    .Select(a => a.ToString())
                    .ToList();

                var isDhcp = CheckIsDhcpIpv4Dns(nic.Id);
                var ifIndex = 0;
                try
                {
                    ifIndex = props.GetIPv4Properties()?.Index ?? 0;
                }
                catch
                {
                    // IPv4 properties may be unavailable on IPv6-only adapters.
                }

                adapters.Add(new NetworkAdapterInfo
                {
                    Id = nic.Id,
                    Name = nic.Name,
                    Description = nic.Description,
                    InterfaceType = nic.NetworkInterfaceType,
                    Status = nic.OperationalStatus,
                    Ipv4Address = ipv4Addr,
                    Ipv6Address = ipv6Addr,
                    CurrentIpv4Dns = isDhcp && ipv4Dns.Count == 0 ? [] : ipv4Dns,
                    CurrentIpv6Dns = ipv6Dns,
                    IsDhcpDns = isDhcp,
                    InterfaceIndex = ifIndex
                });
            }

            // Prioritize physical Wi-Fi and Ethernet adapters with valid IPv4 addresses first
            return adapters
                .OrderByDescending(a => a.InterfaceType is NetworkInterfaceType.Wireless80211 or NetworkInterfaceType.Ethernet or NetworkInterfaceType.GigabitEthernet)
                .ThenByDescending(a => a.Ipv4Address != "—")
                .ThenBy(a => a.Name, StringComparer.OrdinalIgnoreCase)
                .ToList();
        }, ct);
    }

    public async Task<NetworkAdapterInfo?> GetAdapterByIdAsync(string adapterId, CancellationToken ct = default)
    {
        var list = await GetActiveAdaptersAsync(ct);
        return list.FirstOrDefault(a => string.Equals(a.Id, adapterId, StringComparison.OrdinalIgnoreCase));
    }

    private static bool CheckIsDhcpIpv4Dns(string adapterGuid)
    {
        try
        {
            using var key = Registry.LocalMachine.OpenSubKey(
                $@"SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces\{adapterGuid}");
            var nameServer = key?.GetValue("NameServer") as string;
            var profileNameServer = key?.GetValue("ProfileNameServer") as string;
            return string.IsNullOrWhiteSpace(nameServer) && string.IsNullOrWhiteSpace(profileNameServer);
        }
        catch
        {
            return true;
        }
    }

    private static bool IsSiteLocalFec0(string ip) =>
        ip.StartsWith("fec0:", StringComparison.OrdinalIgnoreCase);
}
