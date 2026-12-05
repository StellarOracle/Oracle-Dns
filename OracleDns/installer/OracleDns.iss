; Inno Setup 6 Script for Oracle DNS Changer
#define MyAppName "Oracle DNS Changer"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Oracle Contributors"
#define MyAppURL "https://github.com/StellarOracle/Oracle-Dns"
#define MyAppExeName "Oracle.exe"

[Setup]
AppId={{8F9E6B2D-7B40-4821-83C9-37A1E01E44F1}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
DefaultDirName={autopf}\OracleDns
DefaultGroupName={#MyAppName}
PrivilegesRequired=admin
OutputDir=..\dist-installer
OutputBaseFilename=OracleDns-Setup-{#MyAppVersion}-win-x64
SetupIconFile=..\src\OracleDns\Assets\oracle.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\publish\win-x64\{#MyAppExeName}"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent runascurrentuser
