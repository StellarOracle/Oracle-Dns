using System.Net.NetworkInformation;
using OracleDns.Models;

namespace OracleDns.Services;

/// <summary>
/// Measures ICMP roundtrip latency for DNS servers and benchmarks all presets concurrently.
/// </summary>
public sealed class PingService : IPingService
{
    public async Task<long?> PingDnsServerAsync(string ipv4Address, int timeoutMs = 1800, CancellationToken ct = default)
    {
        if (!DnsValidator.IsValidIpv4(ipv4Address))
            return null;

        const int attempts = 2;
        var samples = new List<long>();

        for (var i = 0; i < attempts; i++)
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                using var ping = new Ping();
                var reply = await ping.SendPingAsync(ipv4Address.Trim(), timeoutMs);
                if (reply.Status == IPStatus.Success)
                    samples.Add(reply.RoundtripTime);
            }
            catch
            {
                // Treat socket/network failure as unreachable sample
            }
        }

        return samples.Count > 0 ? (long)Math.Round(samples.Average()) : null;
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
                var latency = await PingDnsServerAsync(preset.PrimaryIpv4, 1500, ct);
                preset.LatencyMs = latency;
                preset.IsReachable = latency.HasValue;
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
}
