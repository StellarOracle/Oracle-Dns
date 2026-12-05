namespace OracleDns.Models;

public enum LogLevel
{
    Info,
    Success,
    Warning,
    Error
}

/// <summary>
/// Represents a single entry in the mini terminal log and local log file.
/// </summary>
public sealed class LogEntry
{
    public DateTime Timestamp { get; init; } = DateTime.Now;
    public LogLevel Level { get; init; } = LogLevel.Info;
    public string Message { get; init; } = string.Empty;

    public string FormattedLine
    {
        get
        {
            var glyph = Level switch
            {
                LogLevel.Success => "✔",
                LogLevel.Warning => "!",
                LogLevel.Error => "✖",
                _ => "•"
            };
            return $"> [{Timestamp:HH:mm:ss}] {Message} {glyph}";
        }
    }
}
