<#
.SYNOPSIS
    One-click Windows build script for Oracle DNS Changer.
    Builds single-file Oracle.exe and optionally builds the Inno Setup installer (.exe).
#>
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "=== Oracle DNS Changer — Windows Build & Installer ===" -ForegroundColor Cyan

# 1. Ensure .NET 8 SDK is installed
if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
    Write-Host ".NET SDK not found. Installing .NET 8 SDK via winget..." -ForegroundColor Yellow
    winget install Microsoft.DotNet.SDK.8 --accept-package-agreements --accept-source-agreements
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
}

# 2. Generate application icon if missing
if (-not (Test-Path "src\OracleDns\Assets\oracle.ico")) {
    & ".\src\OracleDns\Assets\icon-generator.ps1"
}

# 3. Run unit tests
Write-Host "Running unit tests..." -ForegroundColor Cyan
dotnet test OracleDns.sln --configuration Release

# 4. Publish standalone single-file Oracle.exe
Write-Host "Publishing single-file Oracle.exe..." -ForegroundColor Cyan
dotnet publish src\OracleDns\OracleDns.csproj `
    -c Release `
    -r win-x64 `
    --self-contained true `
    -p:PublishSingleFile=true `
    -p:PublishTrimmed=true `
    -p:TrimMode=partial `
    -o publish\win-x64

Write-Host "Built standalone executable: publish\win-x64\Oracle.exe" -ForegroundColor Green

# 5. Build Inno Setup installer if Inno Setup 6 is installed (or offer install)
$isccPaths = @(
    "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
    "${env:ProgramFiles}\Inno Setup 6\ISCC.exe"
)
$iscc = $isccPaths | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $iscc) {
    Write-Host "Inno Setup 6 not found. Installing via winget to create Setup installer..." -ForegroundColor Yellow
    winget install JRSoftware.InnoSetup --accept-package-agreements --accept-source-agreements
    $iscc = $isccPaths | Where-Object { Test-Path $_ } | Select-Object -First 1
}

if ($iscc) {
    Write-Host "Compiling Windows Setup installer..." -ForegroundColor Cyan
    & $iscc "installer\OracleDns.iss"
    Write-Host "Installer ready at: dist-installer\OracleDns-Setup-1.0.0-win-x64.exe" -ForegroundColor Green
} else {
    Write-Host "Skipping setup installer (ISCC.exe not found). You can run publish\win-x64\Oracle.exe directly as Administrator." -ForegroundColor Yellow
}
