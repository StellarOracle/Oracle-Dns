# Contributing to Oracle

Thank you for helping improve **Oracle DNS Changer**!

## Development Prerequisites
- Windows 10 (1903+) or Windows 11
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- Visual Studio 2022 (17.8+) or JetBrains Rider / VS Code

## Workflow
1. Fork the repository and create a feature branch from `main`.
2. Keep architecture boundaries clean (`Models`, `Services`, `ViewModels`, `Views`).
3. Ensure all operations interacting with WMI, `netsh`, or sockets remain `async` and never block the WPF dispatcher.
4. Add or update unit tests in `src/OracleDns.Tests/` and run:
   ```powershell
   dotnet test OracleDns.sln
   ```
5. Open a Pull Request describing the change and Windows version tested.
