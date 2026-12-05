using OracleDns.Models;
using OracleDns.Services;
using Xunit;

namespace OracleDns.Tests;

public sealed class PresetCatalogTests
{
    [Fact]
    public void BuiltInCatalog_ContainsAllRequiredGlobalAndIranFriendlyProviders()
    {
        var presets = PresetCatalog.GetBuiltInPresets();
        var ids = presets.Select(p => p.Id).ToHashSet(StringComparer.OrdinalIgnoreCase);

        string[] expected =
        [
            "google", "cloudflare", "quad9", "opendns", "adguard", "cleanbrowsing", "comodo",
            "shecan", "403online", "electro", "radargame", "begzar", "pishgaman"
        ];

        foreach (var id in expected)
        {
            Assert.Contains(id, ids);
        }
    }

    [Fact]
    public void BuiltInCatalog_AllPresetsHaveValidPrimaryAndSecondaryIpv4()
    {
        foreach (var preset in PresetCatalog.GetBuiltInPresets())
        {
            Assert.True(DnsValidator.IsValidIpv4(preset.PrimaryIpv4), $"{preset.Name} invalid primary IPv4");
            Assert.True(DnsValidator.IsValidIpv4(preset.SecondaryIpv4), $"{preset.Name} invalid secondary IPv4");
            Assert.True(DnsValidator.IsValidOptionalIpv6(preset.PrimaryIpv6), $"{preset.Name} invalid primary IPv6");
            Assert.True(DnsValidator.IsValidOptionalDohTemplate(preset.DohTemplate), $"{preset.Name} invalid DoH");
        }
    }

    [Fact]
    public void BuiltInCatalog_HasBothCategories()
    {
        var presets = PresetCatalog.GetBuiltInPresets();
        Assert.Equal(7, presets.Count(p => p.Category == DnsCategory.Global));
        Assert.Equal(6, presets.Count(p => p.Category == DnsCategory.IranFriendly));
    }
}
