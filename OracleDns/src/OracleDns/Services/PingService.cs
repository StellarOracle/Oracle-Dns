using System.Diagnostics;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text;
using OracleDns.Models;

namespace OracleDns.Services;

/// <summary>
/// Measures DNS server latency via ICMP echo with automatic UDP/53 DNS query fallback when ICMP is blocked.
/// </summary>
public sealed class PingService : IPingService
{
    public async Task<long?> PingDnsServerAsync(string ipv4Address, int timeoutMs = 1500, CancellationToken ct = default)
    {
        if (!DnsValidator.IsValidIpv4(ipv4Address))
            return null;

        var targetIp = ipv4Address.Trim();
        var probeTimeout = Math.Clamp(timeoutMs, 400, 1100);
        var samples = new List<long>(2);

        for (var i = 0; i < 2; i++)
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                using var ping = new Ping();
                var reply = await ping.SendPingAsync(targetIp, probeTimeout).WaitAsync(ct);
                if (reply.Status == IPStatus.Success)
                {
                    samples.Add(Math.Max(1, reply.RoundtripTime));
                }
                else if (i == 0)
                {
                    break;
                }
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch
            {
                if (i == 0) break;
            }
        }

        if (samples.Count > 0)
            return (long)Math.Round(samples.Average());

        // Fallback: measure real UDP port 53 DNS response latency when ICMP is blocked or dropped.
        try
        {
            var udpMs = await MeasureUdpDnsLatencyAsync(targetIp, timeoutMs, ct);
            if (udpMs.HasValue)
                return udpMs.Value;
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch
        {
            // Server unreachable on both ICMP and UDP/53.
        }

        return null;
    }

    public async Task<DnsPreset?> BenchmarkAllAsync(IEnumerable<DnsPreset> presets, CancellationToken ct = default)
    {
        var list = presets.ToList();
        using var throttle = new SemaphoreSlim(6);

        var tasks = list.Select(async preset =>
        {
            await throttle.WaitAsync(ct);
            try
            {
                preset.IsTesting = true;
                var latency = await PingDnsServerAsync(preset.PrimaryIpv4, 1400, ct);
                preset.LatencyMs = latency;
                preset.IsReachable = latency.HasValue;
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch
            {
                preset.LatencyMs = null;
                preset.IsReachable = false;
            }
            finally
            {
                preset.IsTesting = false;
                throttle.Release();
            }
        });

        await Task.WhenAll(tasks);

        return list
            .Where(p => p.IsReachable && p.LatencyMs.HasValue)
            .OrderBy(p => p.LatencyMs!.Value)
            .FirstOrDefault();
    }

    private static async Task<long?> MeasureUdpDnsLatencyAsync(string dnsServerIp, int timeoutMs, CancellationToken ct)
    {
        var query = BuildDnsQueryPacket("example.com");
        using var udp = new UdpClient();
        var endpoint = new IPEndPoint(IPAddress.Parse(dnsServerIp), 53);

        var sw = Stopwatch.StartNew();
        await udp.SendAsync(query, endpoint, ct);

        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeoutCts.CancelAfter(timeoutMs);

        var result = await udp.ReceiveAsync(timeoutCts.Token);
        sw.Stop();

        return result.Buffer.Length >= 12 ? Math.Max(1, sw.ElapsedMilliseconds) : null;
    }

    private static byte[] BuildDnsQueryPacket(string hostname)
    {
        var packet = new List<byte>(32);
        var txId = (ushort)Random.Shared.Next(1, ushort.MaxValue);
        packet.Add((byte)(txId >> 8));
        packet.Add((byte)(txId & 0xFF));
        packet.AddRange([0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

        foreach (var label in hostname.Split('.'))
        {
            var bytes = Encoding.ASCII.GetBytes(label);
            packet.Add((byte)bytes.Length);
            packet.AddRange(bytes);
        }
        packet.Add(0x00);
        packet.AddRange([0x00, 0x01, 0x00, 0x01]); // QTYPE=A, QCLASS=IN
        return [.. packet];
    }
}
