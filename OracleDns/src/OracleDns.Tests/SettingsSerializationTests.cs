using OracleDns.Models;
using OracleDns.Services;
using Xunit;

namespace OracleDns.Tests;

public sealed class SettingsSerializationTests : IDisposable
{
    private readonly string _tempDir = Path.Combine(Path.GetTempPath(), $"oracle-tests-{Guid.NewGuid():N}");

    [Fact]
    public async Task SettingsRoundTrip_PreservesPreferencesAndCustomProfiles()
    {
        var service = new SettingsService(_tempDir);
        var original = new AppSettings
        {
            Theme = AppThemeMode.Light,
            Language = AppLanguage.Persian,
            EnableDoh = true,
            AutoApplyLastDns = true,
            CustomProfiles =
            [
                new DnsPreset
                {
                    Id = "custom-1",
                    Name = "Office Resolver",
                    PrimaryIpv4 = "192.168.10.2",
                    SecondaryIpv4 = "1.1.1.1"
                }
            ]
        };

        await service.SaveSettingsAsync(original);
        var loaded = await service.LoadSettingsAsync();

        Assert.Equal(AppThemeMode.Light, loaded.Theme);
        Assert.Equal(AppLanguage.Persian, loaded.Language);
        Assert.True(loaded.EnableDoh);
        Assert.Single(loaded.CustomProfiles);
        Assert.Equal("Office Resolver", loaded.CustomProfiles[0].Name);
    }

    [Fact]
    public async Task ExportAndImportProfiles_FiltersInvalidEntriesAndMarksCustom()
    {
        var service = new SettingsService(_tempDir);
        var exportPath = Path.Combine(_tempDir, "profiles.json");

        await service.ExportProfilesAsync(exportPath,
        [
            new DnsPreset { Name = "Valid", PrimaryIpv4 = "9.9.9.9" },
            new DnsPreset { Name = "Invalid", PrimaryIpv4 = "not-an-ip" }
        ]);

        var imported = await service.ImportProfilesAsync(exportPath);
        Assert.Single(imported);
        Assert.Equal("Valid", imported[0].Name);
        Assert.True(imported[0].IsCustom);
    }

    public void Dispose()
    {
        if (Directory.Exists(_tempDir))
            Directory.Delete(_tempDir, recursive: true);
    }
}
