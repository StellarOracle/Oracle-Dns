using System.Globalization;
using System.Windows;
using System.Windows.Data;
using System.Windows.Media;
using OracleDns.Models;
using Brush = System.Windows.Media.Brush;
using Brushes = System.Windows.Media.Brushes;
using Color = System.Windows.Media.Color;
using ColorConverter = System.Windows.Media.ColorConverter;

namespace OracleDns.Converters;

public sealed class BoolToVisibilityConverter : IValueConverter
{
    public bool Invert { get; set; }

    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        var flag = value is bool b && b;
        if (Invert) flag = !flag;
        return flag ? Visibility.Visible : Visibility.Collapsed;
    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture) =>
        value is Visibility v && (Invert ? v != Visibility.Visible : v == Visibility.Visible);
}

public sealed class HexToBrushConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value is string hex && !string.IsNullOrWhiteSpace(hex))
        {
            try
            {
                var color = (Color)ColorConverter.ConvertFromString(hex);
                return new SolidColorBrush(color);
            }
            catch
            {
                // Fallback to cyan accent
            }
        }
        return new SolidColorBrush(Color.FromRgb(34, 211, 238));
    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}

public sealed class LatencyToBrushConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value is string display)
        {
            if (display == "...")
                return new SolidColorBrush(Color.FromRgb(56, 189, 248));
            if (display.Equals("Timeout", StringComparison.OrdinalIgnoreCase))
                return new SolidColorBrush(Color.FromRgb(251, 113, 133));
            if (display == "--")
                return new SolidColorBrush(Color.FromRgb(99, 109, 128));

            var numeric = display.Replace(" ms", string.Empty, StringComparison.OrdinalIgnoreCase).Trim();
            if (long.TryParse(numeric, out var parsedMs))
                return BrushForLatency(parsedMs);

            return new SolidColorBrush(Color.FromRgb(99, 109, 128));
        }

        if (value is long ms)
            return BrushForLatency(ms);

        return new SolidColorBrush(Color.FromRgb(99, 109, 128));
    }

    private static SolidColorBrush BrushForLatency(long ms) => ms switch
    {
        <= 45 => new SolidColorBrush(Color.FromRgb(52, 211, 153)),
        <= 110 => new SolidColorBrush(Color.FromRgb(251, 191, 36)),
        _ => new SolidColorBrush(Color.FromRgb(251, 113, 133))
    };

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}

public sealed class LogLevelToBrushConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture)
    {
        if (value is not LogLevel level) return Brushes.LightGray;
        return level switch
        {
            LogLevel.Success => new SolidColorBrush(Color.FromRgb(52, 211, 153)),
            LogLevel.Warning => new SolidColorBrush(Color.FromRgb(251, 191, 36)),
            LogLevel.Error => new SolidColorBrush(Color.FromRgb(251, 113, 133)),
            _ => new SolidColorBrush(Color.FromRgb(148, 163, 184))
        };
    }

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}

public sealed class NullToVisibilityConverter : IValueConverter
{
    public object Convert(object value, Type targetType, object parameter, CultureInfo culture) =>
        value is null || (value is string s && string.IsNullOrWhiteSpace(s))
            ? Visibility.Collapsed
            : Visibility.Visible;

    public object ConvertBack(object value, Type targetType, object parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}

public sealed class ValuesMatchConverter : IMultiValueConverter
{
    public object Convert(object[] values, Type targetType, object parameter, CultureInfo culture)
    {
        if (values is null || values.Length < 2 || values[0] is null || values[1] is null)
            return false;

        return string.Equals(values[0].ToString(), values[1].ToString(), StringComparison.OrdinalIgnoreCase);
    }

    public object[] ConvertBack(object value, Type targetType, object[] targetTypes, object parameter, CultureInfo culture) =>
        throw new NotSupportedException();
}
