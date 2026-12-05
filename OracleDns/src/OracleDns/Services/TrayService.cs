using System.Drawing;
using System.IO;
using System.Windows;
using OracleDns.Models;
using WinForms = System.Windows.Forms;

namespace OracleDns.Services;

/// <summary>
/// Manages the Windows system tray icon and dynamic context menu for quick connect/disconnect and presets.
/// </summary>
public sealed class TrayService : ITrayService
{
    private WinForms.NotifyIcon? _notifyIcon;
    private Action? _onShowWindow;
    private Action? _onToggleConnection;
    private Action? _onExit;
    private Action<DnsPreset>? _onQuickPreset;

    public void Initialize(
        Action onShowWindow,
        Action onToggleConnection,
        Action onExit,
        Action<DnsPreset> onQuickPreset)
    {
        _onShowWindow = onShowWindow;
        _onToggleConnection = onToggleConnection;
        _onExit = onExit;
        _onQuickPreset = onQuickPreset;

        Icon appIcon;
        try
        {
            var resourceUri = new Uri("pack://application:,,,/Assets/oracle.ico", UriKind.Absolute);
            var streamInfo = System.Windows.Application.GetResourceStream(resourceUri);
            appIcon = streamInfo is not null ? new Icon(streamInfo.Stream) : SystemIcons.Shield;
        }
        catch
        {
            appIcon = SystemIcons.Shield;
        }

        _notifyIcon = new WinForms.NotifyIcon
        {
            Icon = appIcon,
            Text = "Oracle DNS Changer",
            Visible = true
        };

        _notifyIcon.DoubleClick += (_, _) => System.Windows.Application.Current.Dispatcher.Invoke(() => _onShowWindow?.Invoke());
        UpdateState(false, null, []);
    }

    public void UpdateState(bool isConnected, string? activePresetName, IEnumerable<DnsPreset> quickPresets)
    {
        if (_notifyIcon is null) return;

        var statusText = isConnected && !string.IsNullOrWhiteSpace(activePresetName)
            ? $"Oracle DNS — Connected ({activePresetName})"
            : "Oracle DNS — Disconnected";
        _notifyIcon.Text = statusText.Length > 63 ? statusText[..63] : statusText;

        var menu = new WinForms.ContextMenuStrip();

        var openItem = new WinForms.ToolStripMenuItem("Open Oracle");
        openItem.Font = new Font(openItem.Font, System.Drawing.FontStyle.Bold);
        openItem.Click += (_, _) => System.Windows.Application.Current.Dispatcher.Invoke(() => _onShowWindow?.Invoke());
        menu.Items.Add(openItem);

        var toggleItem = new WinForms.ToolStripMenuItem(isConnected ? "Disconnect (Reset to DHCP)" : "Connect Selected DNS");
        toggleItem.Click += (_, _) => System.Windows.Application.Current.Dispatcher.Invoke(() => _onToggleConnection?.Invoke());
        menu.Items.Add(toggleItem);

        var presetsList = quickPresets.Take(6).ToList();
        if (presetsList.Count > 0)
        {
            menu.Items.Add(new WinForms.ToolStripSeparator());
            var presetsMenu = new WinForms.ToolStripMenuItem("Quick Presets");
            foreach (var preset in presetsList)
            {
                var p = preset;
                var item = new WinForms.ToolStripMenuItem($"{p.Name} ({p.PrimaryIpv4})");
                item.Click += (_, _) => System.Windows.Application.Current.Dispatcher.Invoke(() => _onQuickPreset?.Invoke(p));
                presetsMenu.DropDownItems.Add(item);
            }
            menu.Items.Add(presetsMenu);
        }

        menu.Items.Add(new WinForms.ToolStripSeparator());
        var exitItem = new WinForms.ToolStripMenuItem("Exit");
        exitItem.Click += (_, _) => System.Windows.Application.Current.Dispatcher.Invoke(() => _onExit?.Invoke());
        menu.Items.Add(exitItem);

        _notifyIcon.ContextMenuStrip?.Dispose();
        _notifyIcon.ContextMenuStrip = menu;
    }

    public void ShowBalloon(string title, string message)
    {
        _notifyIcon?.ShowBalloonTip(2500, title, message, WinForms.ToolTipIcon.Info);
    }

    public void Dispose()
    {
        if (_notifyIcon is null) return;
        _notifyIcon.Visible = false;
        _notifyIcon.ContextMenuStrip?.Dispose();
        _notifyIcon.Dispose();
        _notifyIcon = null;
    }
}
