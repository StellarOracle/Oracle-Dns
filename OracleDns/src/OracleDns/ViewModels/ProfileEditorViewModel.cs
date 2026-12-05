using System.ComponentModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using OracleDns.Models;
using OracleDns.Services;

namespace OracleDns.ViewModels;

/// <summary>
/// ViewModel backing the Add/Edit Custom DNS Profile modal dialog with validation.
/// </summary>
public partial class ProfileEditorViewModel : ObservableObject
{
    private readonly DnsPreset? _original;

    [ObservableProperty]
    private string _name = string.Empty;

    [ObservableProperty]
    private string _subtitle = "Custom DNS profile";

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
    private string _validationError = string.Empty;

    public bool IsEditing => _original is not null;
    public DnsPreset? Result { get; private set; }
    public event EventHandler<bool>? RequestClose;

    public ProfileEditorViewModel(DnsPreset? existing = null)
    {
        _original = existing;
        if (existing is not null)
        {
            Name = existing.Name;
            Subtitle = existing.Subtitle;
            PrimaryIpv4 = existing.PrimaryIpv4;
            SecondaryIpv4 = existing.SecondaryIpv4;
            PrimaryIpv6 = existing.PrimaryIpv6;
            SecondaryIpv6 = existing.SecondaryIpv6;
            DohTemplate = existing.DohTemplate;
        }
    }

    [RelayCommand]
    private void Save()
    {
        ValidationError = string.Empty;

        if (string.IsNullOrWhiteSpace(Name))
        {
            ValidationError = "Profile name is required.";
            return;
        }

        if (!DnsValidator.IsValidIpv4(PrimaryIpv4))
        {
            ValidationError = "Enter a valid Primary IPv4 address (e.g., 1.1.1.1).";
            return;
        }

        if (!DnsValidator.IsValidOptionalIpv4(SecondaryIpv4))
        {
            ValidationError = "Secondary IPv4 address is invalid.";
            return;
        }

        if (!DnsValidator.IsValidOptionalIpv6(PrimaryIpv6))
        {
            ValidationError = "Primary IPv6 address is invalid.";
            return;
        }

        if (!DnsValidator.IsValidOptionalIpv6(SecondaryIpv6))
        {
            ValidationError = "Secondary IPv6 address is invalid.";
            return;
        }

        if (!DnsValidator.IsValidOptionalDohTemplate(DohTemplate))
        {
            ValidationError = "DoH template must be a valid HTTPS URL.";
            return;
        }

        var badge = Name.Trim().Length >= 2
            ? Name.Trim()[..2].ToUpperInvariant()
            : "DN";

        Result = new DnsPreset
        {
            Id = _original?.Id ?? Guid.NewGuid().ToString("N"),
            Name = Name.Trim(),
            Subtitle = string.IsNullOrWhiteSpace(Subtitle) ? "Custom DNS profile" : Subtitle.Trim(),
            PrimaryIpv4 = PrimaryIpv4.Trim(),
            SecondaryIpv4 = SecondaryIpv4.Trim(),
            PrimaryIpv6 = PrimaryIpv6.Trim(),
            SecondaryIpv6 = SecondaryIpv6.Trim(),
            DohTemplate = DohTemplate.Trim(),
            Category = DnsCategory.Custom,
            BadgeText = badge,
            AccentHex = "#22D3EE",
            IsCustom = true,
            IsFavorite = _original?.IsFavorite ?? true
        };

        RequestClose?.Invoke(this, true);
    }

    [RelayCommand]
    private void Cancel() => RequestClose?.Invoke(this, false);
}
