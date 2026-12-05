using OracleDns.Services;
using Xunit;

namespace OracleDns.Tests;

public sealed class DnsValidationTests
{
    [Theory]
    [InlineData("1.1.1.1", true)]
    [InlineData("178.22.122.100", true)]
    [InlineData("10.202.10.202", true)]
    [InlineData("999.1.1.1", false)]
    [InlineData("1.1.1", false)]
    [InlineData("", false)]
    [InlineData("2001:4860:4860::8888", false)]
    public void IsValidIpv4_ValidatesCorrectly(string input, bool expected)
    {
        Assert.Equal(expected, DnsValidator.IsValidIpv4(input));
    }

    [Theory]
    [InlineData("2606:4700:4700::1111", true)]
    [InlineData("2001:4860:4860::8844", true)]
    [InlineData("1.1.1.1", false)]
    [InlineData("not-an-ip", false)]
    public void IsValidIpv6_ValidatesCorrectly(string input, bool expected)
    {
        Assert.Equal(expected, DnsValidator.IsValidIpv6(input));
    }

    [Theory]
    [InlineData("", true)]
    [InlineData("https://dns.google/dns-query", true)]
    [InlineData("http://insecure.local/dns-query", false)]
    [InlineData("not-a-url", false)]
    public void IsValidOptionalDohTemplate_ValidatesHttpsUrls(string input, bool expected)
    {
        Assert.Equal(expected, DnsValidator.IsValidOptionalDohTemplate(input));
    }
}
