using System.Text.Json.Serialization;
using CommunityToolkit.Mvvm.ComponentModel;

namespace OracleDns.Models;

/// <summary>
/// Categorizes built-in and user-created DNS presets.
/// </summary>
public enum DnsCategory
{
    Global,
    IranFriendly,
    Custom
}

/// <summary>
/// Represents a DNS server preset or user-saved profile with optional IPv6 and DoH endpoints.
/// </summary>
public partial class DnsPreset : ObservableObject
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");

    [ObservableProperty]
    private string _name = string.Empty;

    [ObservableProperty]
    private string _subtitle = string.Empty;

    [ObservableProperty]
    private string _primaryIpv4 = string.Empty;

    [ObservableProperty]
    private string _secondaryIpv4 = string.Empty;

    [ObservableProperty]
    private string _primaryIpv6 = string.Empty;

    [ObservableProperty]
    private string _secondaryIpv6 = string.Empty;

    [ObservableProperty]
    private string _dohTemplate = string.Empty;

    [ObservableProperty]
    private DnsCategory _category = DnsCategory.Global;

    [ObservableProperty]
    private string _badgeText = "DNS";

    [ObservableProperty]
    private string _accentHex = "#22D3EE";

    [ObservableProperty]
    private bool _isFavorite;

    [ObservableProperty]
    private bool _isCustom;

    [ObservableProperty]
    [property: JsonIgnore]
    private long? _latencyMs;

    [ObservableProperty]
    [property: JsonIgnore]
    private bool _isReachable = true;

    [ObservableProperty]
    [property: JsonIgnore]
    private bool _isTesting;

    [JsonIgnore]
    public bool SupportsDoh => !string.IsNullOrWhiteSpace(DohTemplate);

    [JsonIgnore]
    public string LatencyDisplay => IsTesting
        ? "..."
        : LatencyMs.HasValue
            ? $"{LatencyMs.Value} ms"
            : IsReachable ? "--" : "Timeout";

    [JsonIgnore]
    public string SummaryIpDisplay => string.IsNullOrWhiteSpace(SecondaryIpv4)
        ? PrimaryIpv4
        : $"{PrimaryIpv4} / {SecondaryIpv4}";

    partial void OnLatencyMsChanged(long? value) => OnPropertyChanged(nameof(LatencyDisplay));
    partial void OnIsReachableChanged(bool value) => OnPropertyChanged(nameof(LatencyDisplay));
    partial void OnIsTestingChanged(bool value) => OnPropertyChanged(nameof(LatencyDisplay));

    public DnsPreset Clone() => new()
    {
        Id = Id,
        Name = Name,
        Subtitle = Subtitle,
        PrimaryIpv4 = PrimaryIpv4,
        SecondaryIpv4 = SecondaryIpv4,
        PrimaryIpv6 = PrimaryIpv6,
        SecondaryIpv6 = SecondaryIpv6,
        DohTemplate = DohTemplate,
        Category = Category,
        BadgeText = BadgeText,
        AccentHex = AccentHex,
        IsFavorite = IsFavorite,
        IsCustom = IsCustom
    };
}
