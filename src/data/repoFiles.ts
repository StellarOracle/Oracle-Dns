import sln from '../../OracleDns/OracleDns.sln?raw';
import csproj from '../../OracleDns/src/OracleDns/OracleDns.csproj?raw';
import manifest from '../../OracleDns/src/OracleDns/app.manifest?raw';
import appXaml from '../../OracleDns/src/OracleDns/App.xaml?raw';
import appCs from '../../OracleDns/src/OracleDns/App.xaml.cs?raw';
import mainWindowXaml from '../../OracleDns/src/OracleDns/Views/MainWindow.xaml?raw';
import mainWindowCs from '../../OracleDns/src/OracleDns/Views/MainWindow.xaml.cs?raw';
import profileDialogXaml from '../../OracleDns/src/OracleDns/Views/ProfileEditorDialog.xaml?raw';
import profileDialogCs from '../../OracleDns/src/OracleDns/Views/ProfileEditorDialog.xaml.cs?raw';
import mainVm from '../../OracleDns/src/OracleDns/ViewModels/MainViewModel.cs?raw';
import profileVm from '../../OracleDns/src/OracleDns/ViewModels/ProfileEditorViewModel.cs?raw';
import dnsPresetCs from '../../OracleDns/src/OracleDns/Models/DnsPreset.cs?raw';
import adapterModelCs from '../../OracleDns/src/OracleDns/Models/NetworkAdapterInfo.cs?raw';
import settingsModelCs from '../../OracleDns/src/OracleDns/Models/AppSettings.cs?raw';
import backupModelCs from '../../OracleDns/src/OracleDns/Models/DnsBackup.cs?raw';
import logModelCs from '../../OracleDns/src/OracleDns/Models/LogEntry.cs?raw';
import interfacesCs from '../../OracleDns/src/OracleDns/Services/ServiceInterfaces.cs?raw';
import validatorCs from '../../OracleDns/src/OracleDns/Services/DnsValidator.cs?raw';
import catalogCs from '../../OracleDns/src/OracleDns/Services/PresetCatalog.cs?raw';
import dnsServiceCs from '../../OracleDns/src/OracleDns/Services/DnsService.cs?raw';
import networkServiceCs from '../../OracleDns/src/OracleDns/Services/NetworkService.cs?raw';
import pingServiceCs from '../../OracleDns/src/OracleDns/Services/PingService.cs?raw';
import settingsServiceCs from '../../OracleDns/src/OracleDns/Services/SettingsService.cs?raw';
import trayServiceCs from '../../OracleDns/src/OracleDns/Services/TrayService.cs?raw';
import updateServiceCs from '../../OracleDns/src/OracleDns/Services/UpdateService.cs?raw';
import logServiceCs from '../../OracleDns/src/OracleDns/Services/LogService.cs?raw';
import convertersCs from '../../OracleDns/src/OracleDns/Converters/ValueConverters.cs?raw';
import darkThemeXaml from '../../OracleDns/src/OracleDns/Resources/Themes/DarkTheme.xaml?raw';
import lightThemeXaml from '../../OracleDns/src/OracleDns/Resources/Themes/LightTheme.xaml?raw';
import stringsEnXaml from '../../OracleDns/src/OracleDns/Resources/Localization/Strings.en.xaml?raw';
import stringsFaXaml from '../../OracleDns/src/OracleDns/Resources/Localization/Strings.fa.xaml?raw';
import logoSvg from '../../OracleDns/src/OracleDns/Assets/oracle-logo.svg?raw';
import iconGenPs1 from '../../OracleDns/src/OracleDns/Assets/icon-generator.ps1?raw';
import testsCsproj from '../../OracleDns/src/OracleDns.Tests/OracleDns.Tests.csproj?raw';
import validationTestsCs from '../../OracleDns/src/OracleDns.Tests/DnsValidationTests.cs?raw';
import catalogTestsCs from '../../OracleDns/src/OracleDns.Tests/PresetCatalogTests.cs?raw';
import settingsTestsCs from '../../OracleDns/src/OracleDns.Tests/SettingsSerializationTests.cs?raw';
import workflowYml from '../../OracleDns/.github/workflows/release.yml?raw';
import innoIss from '../../OracleDns/installer/OracleDns.iss?raw';
import buildPs1 from '../../OracleDns/build-and-install.ps1?raw';
import gitignore from '../../OracleDns/.gitignore?raw';
import license from '../../OracleDns/LICENSE?raw';
import contributing from '../../OracleDns/CONTRIBUTING.md?raw';
import changelog from '../../OracleDns/CHANGELOG.md?raw';
import readme from '../../OracleDns/README.md?raw';

export interface RepoFileEntry {
  path: string;
  group: 'Solution & Config' | 'Views & App' | 'ViewModels' | 'Models' | 'Services' | 'Resources & Assets' | 'Tests' | 'GitHub & Installer';
  language: string;
  content: string;
}

export const REPO_FILES: RepoFileEntry[] = [
  { path: 'OracleDns.sln', group: 'Solution & Config', language: 'sln', content: sln },
  { path: 'src/OracleDns/OracleDns.csproj', group: 'Solution & Config', language: 'xml', content: csproj },
  { path: 'src/OracleDns/app.manifest', group: 'Solution & Config', language: 'xml', content: manifest },
  { path: 'src/OracleDns/App.xaml', group: 'Views & App', language: 'xml', content: appXaml },
  { path: 'src/OracleDns/App.xaml.cs', group: 'Views & App', language: 'csharp', content: appCs },
  { path: 'src/OracleDns/Views/MainWindow.xaml', group: 'Views & App', language: 'xml', content: mainWindowXaml },
  { path: 'src/OracleDns/Views/MainWindow.xaml.cs', group: 'Views & App', language: 'csharp', content: mainWindowCs },
  { path: 'src/OracleDns/Views/ProfileEditorDialog.xaml', group: 'Views & App', language: 'xml', content: profileDialogXaml },
  { path: 'src/OracleDns/Views/ProfileEditorDialog.xaml.cs', group: 'Views & App', language: 'csharp', content: profileDialogCs },
  { path: 'src/OracleDns/ViewModels/MainViewModel.cs', group: 'ViewModels', language: 'csharp', content: mainVm },
  { path: 'src/OracleDns/ViewModels/ProfileEditorViewModel.cs', group: 'ViewModels', language: 'csharp', content: profileVm },
  { path: 'src/OracleDns/Models/DnsPreset.cs', group: 'Models', language: 'csharp', content: dnsPresetCs },
  { path: 'src/OracleDns/Models/NetworkAdapterInfo.cs', group: 'Models', language: 'csharp', content: adapterModelCs },
  { path: 'src/OracleDns/Models/AppSettings.cs', group: 'Models', language: 'csharp', content: settingsModelCs },
  { path: 'src/OracleDns/Models/DnsBackup.cs', group: 'Models', language: 'csharp', content: backupModelCs },
  { path: 'src/OracleDns/Models/LogEntry.cs', group: 'Models', language: 'csharp', content: logModelCs },
  { path: 'src/OracleDns/Services/ServiceInterfaces.cs', group: 'Services', language: 'csharp', content: interfacesCs },
  { path: 'src/OracleDns/Services/DnsValidator.cs', group: 'Services', language: 'csharp', content: validatorCs },
  { path: 'src/OracleDns/Services/PresetCatalog.cs', group: 'Services', language: 'csharp', content: catalogCs },
  { path: 'src/OracleDns/Services/DnsService.cs', group: 'Services', language: 'csharp', content: dnsServiceCs },
  { path: 'src/OracleDns/Services/NetworkService.cs', group: 'Services', language: 'csharp', content: networkServiceCs },
  { path: 'src/OracleDns/Services/PingService.cs', group: 'Services', language: 'csharp', content: pingServiceCs },
  { path: 'src/OracleDns/Services/SettingsService.cs', group: 'Services', language: 'csharp', content: settingsServiceCs },
  { path: 'src/OracleDns/Services/TrayService.cs', group: 'Services', language: 'csharp', content: trayServiceCs },
  { path: 'src/OracleDns/Services/UpdateService.cs', group: 'Services', language: 'csharp', content: updateServiceCs },
  { path: 'src/OracleDns/Services/LogService.cs', group: 'Services', language: 'csharp', content: logServiceCs },
  { path: 'src/OracleDns/Converters/ValueConverters.cs', group: 'Resources & Assets', language: 'csharp', content: convertersCs },
  { path: 'src/OracleDns/Resources/Themes/DarkTheme.xaml', group: 'Resources & Assets', language: 'xml', content: darkThemeXaml },
  { path: 'src/OracleDns/Resources/Themes/LightTheme.xaml', group: 'Resources & Assets', language: 'xml', content: lightThemeXaml },
  { path: 'src/OracleDns/Resources/Localization/Strings.en.xaml', group: 'Resources & Assets', language: 'xml', content: stringsEnXaml },
  { path: 'src/OracleDns/Resources/Localization/Strings.fa.xaml', group: 'Resources & Assets', language: 'xml', content: stringsFaXaml },
  { path: 'src/OracleDns/Assets/oracle-logo.svg', group: 'Resources & Assets', language: 'xml', content: logoSvg },
  { path: 'src/OracleDns/Assets/icon-generator.ps1', group: 'Resources & Assets', language: 'powershell', content: iconGenPs1 },
  { path: 'src/OracleDns.Tests/OracleDns.Tests.csproj', group: 'Tests', language: 'xml', content: testsCsproj },
  { path: 'src/OracleDns.Tests/DnsValidationTests.cs', group: 'Tests', language: 'csharp', content: validationTestsCs },
  { path: 'src/OracleDns.Tests/PresetCatalogTests.cs', group: 'Tests', language: 'csharp', content: catalogTestsCs },
  { path: 'src/OracleDns.Tests/SettingsSerializationTests.cs', group: 'Tests', language: 'csharp', content: settingsTestsCs },
  { path: '.github/workflows/release.yml', group: 'GitHub & Installer', language: 'yaml', content: workflowYml },
  { path: 'installer/OracleDns.iss', group: 'GitHub & Installer', language: 'ini', content: innoIss },
  { path: 'build-and-install.ps1', group: 'GitHub & Installer', language: 'powershell', content: buildPs1 },
  { path: 'README.md', group: 'GitHub & Installer', language: 'markdown', content: readme },
  { path: 'CHANGELOG.md', group: 'GitHub & Installer', language: 'markdown', content: changelog },
  { path: 'CONTRIBUTING.md', group: 'GitHub & Installer', language: 'markdown', content: contributing },
  { path: 'LICENSE', group: 'GitHub & Installer', language: 'text', content: license },
  { path: '.gitignore', group: 'GitHub & Installer', language: 'text', content: gitignore },
];
