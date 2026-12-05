using System.IO;
using System.Text;
using OracleDns.Models;

namespace OracleDns.Services;

/// <summary>
/// Thread-safe application logger that streams entries to the UI terminal and persists to a local log file.
/// </summary>
public sealed class LogService : ILogService
{
    private readonly List<LogEntry> _entries = [];
    private readonly object _sync = new();

    public string LogFilePath { get; }

    public IReadOnlyList<LogEntry> Entries
    {
        get
        {
            lock (_sync)
            {
                return _entries.ToList();
            }
        }
    }

    public event EventHandler<LogEntry>? EntryAdded;

    public LogService(string appDataDirectory)
    {
        var logsDir = Path.Combine(appDataDirectory, "logs");
        Directory.CreateDirectory(logsDir);
        LogFilePath = Path.Combine(logsDir, $"oracle-{DateTime.Now:yyyyMMdd}.log");
    }

    public void Log(LogLevel level, string message)
    {
        var entry = new LogEntry
        {
            Timestamp = DateTime.Now,
            Level = level,
            Message = message
        };

        lock (_sync)
        {
            _entries.Add(entry);
            if (_entries.Count > 500)
                _entries.RemoveAt(0);

            try
            {
                File.AppendAllText(LogFilePath, entry.FormattedLine + Environment.NewLine, Encoding.UTF8);
            }
            catch
            {
                // Ignore transient file-lock errors so logging never crashes UI operations.
            }
        }

        EntryAdded?.Invoke(this, entry);
    }

    public string ExportAllText()
    {
        lock (_sync)
        {
            return string.Join(Environment.NewLine, _entries.Select(e => e.FormattedLine));
        }
    }

    public void Clear()
    {
        lock (_sync)
        {
            _entries.Clear();
        }
    }
}
