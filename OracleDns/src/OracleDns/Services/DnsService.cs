using System.Diagnostics;
using System.Management;
using System.Net;
using System.Net.Sockets;
using System.Security.Principal;
using System.Text;
using OracleDns.Models;

namespace OracleDns.Services;

/// <summary>
/// Applies, resets, backs up, flushes, and verifies Windows DNS and Windows 11 DoH settings via WMI and netsh.
/// </summary>
public sealed class DnsService : IDnsService
{
    public bool IsAdministrator()
    {
        using var identity = WindowsIdentity.GetCurrent();
        var principal = new WindowsPrincipal(identity);
        return principal.IsInRole(WindowsBuiltInRole.Administrator);
    }

    public bool IsWindows11OrNewer() =>
        OperatingSystem.IsWindowsVersionAtLeast(10, 0, 22000);

    public async Task ApplyDnsAsync(NetworkAdapterInfo adapter, DnsPreset preset, bool enableDoh, CancellationToken ct = default)
    {
        if (!DnsValidator.IsValidIpv4(preset.PrimaryIpv4))
            throw new ArgumentException($"Invalid primary IPv4 address: {preset.PrimaryIpv4}");

        var ipv4Servers = new List<string> { preset.PrimaryIpv4.Trim() };
        if (!string.IsNullOrWhiteSpace(preset.SecondaryIpv4) && DnsValidator.IsValidIpv4(preset.SecondaryIpv4))
            ipv4Servers.Add(preset.SecondaryIpv4.Trim());

        // 1. Apply IPv4 DNS via netsh (InterfaceIndex), PowerShell Set-DnsClientServerAddress, or WMI fallback
        await SetIpv4DnsReliableAsync(adapter, [.. ipv4Servers], ct);

        // 2. Apply IPv6 DNS via netsh if provided, otherwise reset IPv6 DNS to DHCP to prevent leaks
        if (!string.IsNullOrWhiteSpace(preset.PrimaryIpv6) && DnsValidator.IsValidIpv6(preset.PrimaryIpv6))
        {
            await RunProcessAsync("netsh",
                ["interface", "ipv6", "set", "dnsservers", $"name={adapter.Name}", "static", preset.PrimaryIpv6.Trim(), "primary"],
                ct, ignoreNonZero: true);

            if (!string.IsNullOrWhiteSpace(preset.SecondaryIpv6) && DnsValidator.IsValidIpv6(preset.SecondaryIpv6))
            {
                await RunProcessAsync("netsh",
                    ["interface", "ipv6", "add", "dnsservers", $"name={adapter.Name}", preset.SecondaryIpv6.Trim(), "index=2"],
                    ct, ignoreNonZero: true);
            }
        }
        else
        {
            await RunProcessAsync("netsh",
                ["interface", "ipv6", "set", "dnsservers", $"name={adapter.Name}", "source=dhcp"],
                ct, ignoreNonZero: true);
        }

        // 3. Configure Windows 11 DNS over HTTPS (DoH) if enabled and validated
        if (IsWindows11OrNewer())
        {
            var hasValidDoh = enableDoh &&
                              preset.SupportsDoh &&
                              DnsValidator.IsValidOptionalDohTemplate(preset.DohTemplate) &&
                              !string.IsNullOrWhiteSpace(preset.DohTemplate);

            foreach (var ip in ipv4Servers)
            {
                if (hasValidDoh)
                {
                    await RunProcessAsync("netsh",
                        ["dns", "add", "encryption", $"server={ip}", $"dohtemplate={preset.DohTemplate.Trim()}", "autoupgrade=yes", "udpfallback=no"],
                        ct, ignoreNonZero: true);
                }
                else
                {
                    await RunProcessAsync("netsh",
                        ["dns", "delete", "encryption", $"server={ip}"],
                        ct, ignoreNonZero: true);
                }
            }
        }

        await RunProcessAsync("ipconfig", ["/flushdns"], ct, ignoreNonZero: true);
        await Task.Delay(350, ct);
    }

    public async Task ResetToDhcpAsync(NetworkAdapterInfo adapter, CancellationToken ct = default)
    {
        // Reset IPv4 DNS via netsh / PowerShell / WMI fallback
        await SetIpv4DnsReliableAsync(adapter, null, ct);

        // Reset IPv6 DNS via netsh
        await RunProcessAsync("netsh",
            ["interface", "ipv6", "set", "dnsservers", $"name={adapter.Name}", "source=dhcp"],
            ct, ignoreNonZero: true);

        // Clean up any DoH rules for previous servers on Windows 11
        if (IsWindows11OrNewer())
        {
            foreach (var ip in adapter.CurrentIpv4Dns.Where(DnsValidator.IsValidIpv4))
            {
                await RunProcessAsync("netsh", ["dns", "delete", "encryption", $"server={ip.Trim()}"], ct, ignoreNonZero: true);
            }
        }

        await RunProcessAsync("ipconfig", ["/flushdns"], ct, ignoreNonZero: true);
        await Task.Delay(350, ct);
    }

    public Task FlushDnsCacheAsync(CancellationToken ct = default) =>
        RunProcessAsync("ipconfig", ["/flushdns"], ct);

    public Task<DnsBackup> CaptureBackupAsync(IReadOnlyList<NetworkAdapterInfo> adapters, CancellationToken ct = default)
    {
        return Task.Run(() =>
        {
            ct.ThrowIfCancellationRequested();
            var backup = new DnsBackup { CapturedAtUtc = DateTime.UtcNow };
            foreach (var adapter in adapters)
            {
                backup.Adapters[adapter.Id] = new AdapterDnsBackupEntry
                {
                    AdapterId = adapter.Id,
                    AdapterName = adapter.Name,
                    WasDhcpIpv4 = adapter.IsDhcpDns,
                    Ipv4Dns = adapter.IsDhcpDns ? [] : [.. adapter.CurrentIpv4Dns],
                    WasDhcpIpv6 = adapter.CurrentIpv6Dns.Count == 0,
                    Ipv6Dns = [.. adapter.CurrentIpv6Dns]
                };
            }
            return backup;
        }, ct);
    }

    public async Task RestoreBackupAsync(DnsBackup backup, IReadOnlyList<NetworkAdapterInfo> adapters, CancellationToken ct = default)
    {
        foreach (var adapter in adapters)
        {
            if (!backup.Adapters.TryGetValue(adapter.Id, out var entry))
                continue;

            var validIpv4Backup = entry.Ipv4Dns.Where(DnsValidator.IsValidIpv4).Select(ip => ip.Trim()).ToArray();
            if (entry.WasDhcpIpv4 || validIpv4Backup.Length == 0)
            {
                await SetIpv4DnsReliableAsync(adapter, null, ct);
            }
            else
            {
                await SetIpv4DnsReliableAsync(adapter, validIpv4Backup, ct);
            }

            var validIpv6Backup = entry.Ipv6Dns.Where(DnsValidator.IsValidIpv6).Select(ip => ip.Trim()).ToArray();
            if (entry.WasDhcpIpv6 || validIpv6Backup.Length == 0)
            {
                await RunProcessAsync("netsh",
                    ["interface", "ipv6", "set", "dnsservers", $"name={adapter.Name}", "source=dhcp"],
                    ct, ignoreNonZero: true);
            }
            else
            {
                await RunProcessAsync("netsh",
                    ["interface", "ipv6", "set", "dnsservers", $"name={adapter.Name}", "static", validIpv6Backup[0], "primary"],
                    ct, ignoreNonZero: true);
            }
        }

        await RunProcessAsync("ipconfig", ["/flushdns"], ct, ignoreNonZero: true);
        await Task.Delay(350, ct);
    }

    public async Task<DnsVerificationResult> VerifyDnsConnectivityAsync(
        NetworkAdapterInfo adapter,
        DnsPreset? expectedPreset,
        CancellationToken ct = default)
    {
        var activeDns = adapter.CurrentIpv4Dns.FirstOrDefault();
        var serverToQuery = !string.IsNullOrWhiteSpace(activeDns) ? activeDns : "1.1.1.1";

        var sw = Stopwatch.StartNew();
        try
        {
            var resolvedIp = await SendUdpDnsQueryAsync(serverToQuery, "example.com", ct);
            sw.Stop();

            var matches = expectedPreset is null ||
                          string.Equals(activeDns, expectedPreset.PrimaryIpv4, StringComparison.OrdinalIgnoreCase);

            var summary = matches
                ? $"Verified via {serverToQuery} -> {resolvedIp} ({sw.ElapsedMilliseconds} ms)"
                : $"Resolved via {serverToQuery} -> {resolvedIp}, mismatch with {expectedPreset?.PrimaryIpv4}";

            return new DnsVerificationResult(
                true,
                serverToQuery,
                resolvedIp,
                sw.ElapsedMilliseconds,
                matches,
                summary);
        }
        catch (Exception ex)
        {
            sw.Stop();
            return new DnsVerificationResult(
                false,
                serverToQuery,
                "—",
                sw.ElapsedMilliseconds,
                false,
                $"DNS query to {serverToQuery} failed: {ex.Message}");
        }
    }

    private static async Task SetIpv4DnsReliableAsync(NetworkAdapterInfo adapter, string[]? dnsServers, CancellationToken ct)
    {
        var netshTarget = adapter.InterfaceIndex > 0
            ? adapter.InterfaceIndex.ToString()
            : adapter.Name;

        string? netshError = null;
        try
        {
            if (dnsServers is null || dnsServers.Length == 0)
            {
                await RunProcessAsync("netsh",
                    ["interface", "ipv4", "set", "dnsservers", $"name={netshTarget}", "source=dhcp"],
                    ct);
            }
            else
            {
                await RunProcessAsync("netsh",
                    ["interface", "ipv4", "set", "dnsservers", $"name={netshTarget}", "source=static", $"address={dnsServers[0]}", "validate=no"],
                    ct);

                if (dnsServers.Length > 1)
                {
                    await RunProcessAsync("netsh",
                        ["interface", "ipv4", "add", "dnsservers", $"name={netshTarget}", $"address={dnsServers[1]}", "index=2", "validate=no"],
                        ct);
                }
            }
            return;
        }
        catch (Exception ex)
        {
            netshError = ex.Message;
        }

        string? psError = null;
        try
        {
            var psTarget = adapter.InterfaceIndex > 0
                ? $"-InterfaceIndex {adapter.InterfaceIndex}"
                : $"-InterfaceAlias '{adapter.Name.Replace("'", "''")}'";

            var psCommand = (dnsServers is null || dnsServers.Length == 0)
                ? $"Set-DnsClientServerAddress {psTarget} -ResetServerAddresses"
                : $"Set-DnsClientServerAddress {psTarget} -ServerAddresses @('{string.Join("','", dnsServers)}')";

            var encodedCommand = Convert.ToBase64String(Encoding.Unicode.GetBytes(psCommand));
            await RunProcessAsync("powershell.exe",
                ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encodedCommand],
                ct);
            return;
        }
        catch (Exception ex)
        {
            psError = ex.Message;
        }

        try
        {
            await Task.Run(() => SetIpv4DnsViaWmi(adapter.Id, dnsServers), ct);
        }
        catch (Exception wmiEx)
        {
            throw new InvalidOperationException(
                $"DNS update failed ({netshError ?? "netsh error"}; {psError ?? "ps error"}; {wmiEx.Message})",
                wmiEx);
        }
    }

    private static void SetIpv4DnsViaWmi(string adapterSettingId, string[]? dnsServers)
    {
        if (!Guid.TryParse(adapterSettingId, out var parsedGuid))
            throw new InvalidOperationException("Invalid network adapter identifier.");

        var wqlGuid = parsedGuid.ToString("B").ToUpperInvariant();
        using var searcher = new ManagementObjectSearcher(
            $"SELECT * FROM Win32_NetworkAdapterConfiguration WHERE SettingID = '{wqlGuid}'");

        var matched = false;
        foreach (ManagementObject obj in searcher.Get())
        {
            matched = true;
            using var inParams = obj.GetMethodParameters("SetDNSServerSearchOrder");
            inParams["DNSServerSearchOrder"] = dnsServers;
            using var outParams = obj.InvokeMethod("SetDNSServerSearchOrder", inParams, null);

            var returnCode = Convert.ToUInt32(outParams?["ReturnValue"] ?? 1u);
            if (returnCode is not 0 and not 1)
            {
                throw new InvalidOperationException($"WMI SetDNSServerSearchOrder returned error code {returnCode}.");
            }
        }

        if (!matched)
            throw new InvalidOperationException("Selected network adapter was not found in WMI.");
    }

    private static async Task RunProcessAsync(
        string fileName,
        IReadOnlyList<string> arguments,
        CancellationToken ct,
        bool ignoreNonZero = false)
    {
        var psi = new ProcessStartInfo
        {
            FileName = fileName,
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8
        };

        foreach (var arg in arguments)
            psi.ArgumentList.Add(arg);

        using var process = Process.Start(psi)
            ?? throw new InvalidOperationException($"Unable to start {fileName}.");

        var stdOutTask = process.StandardOutput.ReadToEndAsync(ct);
        var stdErrTask = process.StandardError.ReadToEndAsync(ct);

        await process.WaitForExitAsync(ct);
        var stdout = await stdOutTask;
        var stderr = await stdErrTask;

        if (!ignoreNonZero && process.ExitCode != 0)
        {
            var details = string.IsNullOrWhiteSpace(stderr) ? stdout : stderr;
            throw new InvalidOperationException($"{fileName} failed (exit {process.ExitCode}): {details.Trim()}");
        }
    }

    /// <summary>
    /// Sends a minimal RFC 1035 UDP DNS A-record query directly to the target DNS IP on port 53.
    /// </summary>
    private static async Task<string> SendUdpDnsQueryAsync(string dnsServerIp, string hostname, CancellationToken ct)
    {
        var query = BuildDnsQueryPacket(hostname);
        using var udp = new UdpClient();
        udp.Client.ReceiveTimeout = 2500;
        var endpoint = new IPEndPoint(IPAddress.Parse(dnsServerIp), 53);

        await udp.SendAsync(query, endpoint, ct);
        using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeoutCts.CancelAfter(2500);

        var result = await udp.ReceiveAsync(timeoutCts.Token);
        var buffer = result.Buffer;

        if (buffer.Length < 12)
            throw new InvalidOperationException("Malformed DNS response packet.");

        var answerCount = (buffer[6] << 8) | buffer[7];
        if (answerCount < 1)
            throw new InvalidOperationException("DNS server returned zero answer records.");

        // Parse IPv4 RDATA (last 4 bytes of first A record when response ends with A record)
        var ipBytes = buffer[^4..];
        return new IPAddress(ipBytes).ToString();
    }

    private static byte[] BuildDnsQueryPacket(string hostname)
    {
        using var ms = new System.IO.MemoryStream();
        var txId = (ushort)Random.Shared.Next(1, ushort.MaxValue);
        ms.WriteByte((byte)(txId >> 8));
        ms.WriteByte((byte)(txId & 0xFF));
        ms.Write([0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);

        foreach (var label in hostname.Split('.'))
        {
            var bytes = Encoding.ASCII.GetBytes(label);
            ms.WriteByte((byte)bytes.Length);
            ms.Write(bytes);
        }
        ms.WriteByte(0x00); // root label
        ms.Write([0x00, 0x01, 0x00, 0x01]); // QTYPE=A, QCLASS=IN
        return ms.ToArray();
    }
}
