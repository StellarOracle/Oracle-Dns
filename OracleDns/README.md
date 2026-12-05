<div align="center">
  <img src="src/OracleDns/Assets/oracle-logo.svg" width="88" height="88" alt="Oracle Logo" />
  <h1>Oracle DNS Changer</h1>
  <p>A fast, compact, terminal-inspired DNS changer for Windows 10 &amp; Windows 11 built with C# 12, .NET 8, and WPF.</p>

  [![License: MIT](https://img.shields.io/badge/License-MIT-22D3EE.svg)](LICENSE)
  [![.NET 8](https://img.shields.io/badge/.NET-8.0-512BD4.svg)](https://dotnet.microsoft.com/download/dotnet/8.0)
  [![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D6.svg)](#installation)
</div>

---

## Screenshots

| Dark Mode (English) | Light Mode &amp; Persian (RTL) |
| :---: | :---: |
| `docs/screenshots/oracle-dark-en.png` *(placeholder)* | `docs/screenshots/oracle-light-fa.png` *(placeholder)* |

---

## Features
- **Borderless 420×640 Terminal-Modern UI** with Windows 11 Mica backdrop, rounded corners, and Dark/Light themes.
- **Active Adapter Detection**: Automatically lists Wi-Fi and Ethernet adapters with live IPv4/IPv6 DNS readouts.
- **13 Built-In Presets**:
  - **Global**: Cloudflare, Google Public DNS, Quad9, OpenDNS, AdGuard DNS, CleanBrowsing, Comodo Secure.
  - **Iran-Friendly**: Shecan, 403.online, Electro, Radar Game, Begzar, Pishgaman.
- **Latency Benchmarking**: Ping individual servers or click **Find Fastest** to benchmark all servers concurrently.
- **Custom Profiles & JSON Sync**: Add, edit, delete, favorite, import, and export custom IPv4/IPv6/DoH profiles.
- **Windows 11 DoH**: Enable encrypted DNS over HTTPS via `netsh dns add encryption`.
- **First-Run Safety Backup**: Automatically saves your original DNS settings on launch and restores them anytime.
- **Connectivity Verification**: Direct UDP/53 RFC 1035 query check + one-click `ipconfig /flushdns` and DHCP reset.
- **System Tray & Autostart**: Minimize to tray with quick-switch presets, start with Windows, auto-apply last DNS.
- **Bilingual UI**: Full English (LTR) and Persian / فارسی (RTL) localization.
- **Zero Telemetry**: No tracking or analytics; only DNS tests and optional GitHub Releases update checks.

---

## Installation
1. Download `Oracle.exe` (or `OracleDns-Setup-x.y.z-win-x64.exe`) from the [Releases](https://github.com/oracle-dns/oracle/releases) page.
2. Run as **Administrator** (required by Windows to update adapter DNS settings).

---

## Build Instructions

### Prerequisites
- Windows 10 or Windows 11
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)

### Clone, Test & Publish Single-File `.exe`
```powershell
git clone https://github.com/oracle-dns/oracle.git
cd oracle

# Generate oracle.ico if needed
./src/OracleDns/Assets/icon-generator.ps1

# Run unit tests
dotnet test OracleDns.sln

# Publish self-contained single-file executable
dotnet publish src/OracleDns/OracleDns.csproj `
  -c Release `
  -r win-x64 `
  --self-contained true `
  -p:PublishSingleFile=true `
  -p:PublishTrimmed=true `
  -p:TrimMode=partial `
  -o publish/win-x64
```

---

## Usage
1. Select your active **Wi-Fi** or **Ethernet** adapter at the top.
2. Choose a DNS preset or click **Find Fastest** to benchmark all servers.
3. Click the central **Power** button to apply DNS (and optionally toggle **DoH** on Windows 11).
4. Use **Verify** to test live DNS resolution or **DHCP** / **Restore Original Backup** to revert.

---

## FAQ
**Why does Oracle ask for Administrator privileges?**  
Windows requires elevation (`requireAdministrator`) for WMI (`Win32_NetworkAdapterConfiguration`) and `netsh` to modify system DNS and DoH policies.

**Does Oracle work on Windows 10?**  
Yes. All core IPv4/IPv6 DNS features work on Windows 10; Windows 11 adds native `netsh dns` DoH rules and Mica backdrop.

**Where are settings and logs stored?**  
Under `%AppData%\OracleDns\` (`settings.json`, `backup.json`, and `logs\oracle-YYYYMMDD.log`).

---

## License
Distributed under the [MIT License](LICENSE).
