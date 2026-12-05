import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
  AdapterItem,
  BUILT_IN_PRESETS,
  DnsPresetItem,
  INITIAL_ADAPTERS,
  findFastestPreset,
  measureDeterministicLatency,
  validateProfileInput,
} from '../utils/dnsLogic';
import { OracleLogo } from './OracleLogo';

interface LogLine {
  id: string;
  time: string;
  level: 'info' | 'success' | 'warning' | 'error';
  message: string;
}

const COPY = {
  en: {
    appTitle: 'Oracle',
    tabDns: 'DNS',
    tabProfiles: 'Profiles',
    tabSettings: 'Settings',
    findFastest: 'Find Fastest',
    flush: 'Flush',
    dhcp: 'DHCP',
    verify: 'Verify',
    dohLabel: 'DNS over HTTPS (Win 11)',
    all: 'All',
    global: 'Global',
    iran: 'Iran-Friendly',
    fav: 'Favorites',
    searchPlaceholder: 'Search...',
    addProfile: 'Add Profile',
    importJson: 'Import',
    exportJson: 'Export',
    restoreBackup: 'Restore Original Backup',
    checkUpdates: 'Check Updates',
    copyLogs: 'Copy Logs',
    startWin: 'Start with Windows',
    startMin: 'Start minimized to tray',
    autoApply: 'Auto-apply last DNS on launch',
    autoUpdate: 'Check GitHub Releases on launch',
    darkTheme: 'Dark Theme (#0B0D10)',
    persianLang: 'Persian RTL (فارسی)',
    connectedPrefix: 'CONNECTED',
    dhcpStatus: 'AUTOMATIC (DHCP)',
    terminalTitle: 'ORACLE TERMINAL',
    ipv4Dns: 'IPv4 DNS',
    ipv6Dns: 'IPv6 DNS',
  },
  fa: {
    appTitle: 'اوراکل',
    tabDns: 'دی‌ان‌اس',
    tabProfiles: 'پروفایل‌ها',
    tabSettings: 'تنظیمات',
    findFastest: 'سریع‌ترین',
    flush: 'پاکسازی',
    dhcp: 'DHCP',
    verify: 'تست DNS',
    dohLabel: 'دی‌ان‌اس روی HTTPS (ویندوز ۱۱)',
    all: 'همه',
    global: 'جهانی',
    iran: 'تحریم‌شکن',
    fav: 'محبوب‌ها',
    searchPlaceholder: 'جستجو...',
    addProfile: 'افزودن پروفایل',
    importJson: 'ورود JSON',
    exportJson: 'خروجی JSON',
    restoreBackup: 'بازگردانی بکاپ اولیه',
    checkUpdates: 'بررسی نسخه جدید',
    copyLogs: 'کپی گزارش',
    startWin: 'اجرا با روشن شدن ویندوز',
    startMin: 'اجرای مخفی در سینی سیستم',
    autoApply: 'اعمال خودکار آخرین دی‌ان‌اس',
    autoUpdate: 'بررسی آپدیت گیت‌هاب در شروع',
    darkTheme: 'پوسته تیره (#0B0D10)',
    persianLang: 'زبان فارسی (RTL)',
    connectedPrefix: 'متصل',
    dhcpStatus: 'خودکار (DHCP)',
    terminalTitle: 'ترمینال اوراکل',
    ipv4Dns: 'دی‌ان‌اس IPv4',
    ipv6Dns: 'دی‌ان‌اس IPv6',
  },
};

function nowStamp(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export function OracleDesktopWindow() {
  const [adapters, setAdapters] = useState<AdapterItem[]>(INITIAL_ADAPTERS);
  const [selectedAdapterId, setSelectedAdapterId] = useState<string>(INITIAL_ADAPTERS[0].id);
  const [presets, setPresets] = useState<DnsPresetItem[]>(BUILT_IN_PRESETS);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('cloudflare');
  const [activeNav, setActiveNav] = useState<'dns' | 'profiles' | 'settings'>('dns');
  const [filterCat, setFilterCat] = useState<'all' | 'Global' | 'IranFriendly' | 'favorites'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDarkWindow, setIsDarkWindow] = useState(true);
  const [isPersian, setIsPersian] = useState(false);
  const [enableDoh, setEnableDoh] = useState(true);
  const [startWithWindows, setStartWithWindows] = useState(false);
  const [startMinimized, setStartMinimized] = useState(false);
  const [autoApplyLast, setAutoApplyLast] = useState(false);
  const [autoUpdate, setAutoUpdate] = useState(true);
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const [copiedLogs, setCopiedLogs] = useState(false);

  // Profile editor modal inside window
  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formPrimary4, setFormPrimary4] = useState('');
  const [formSecondary4, setFormSecondary4] = useState('');
  const [formPrimary6, setFormPrimary6] = useState('');
  const [formSecondary6, setFormSecondary6] = useState('');
  const [formDoh, setFormDoh] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [logs, setLogs] = useState<LogLine[]>([
    { id: '1', time: '11:20:02', level: 'info', message: 'Initial DNS settings backed up.' },
    { id: '2', time: '11:20:02', level: 'success', message: 'Oracle v1.0.0 ready (2 active adapters).' },
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const terminalScrollRef = useRef<HTMLDivElement>(null);
  const t = isPersian ? COPY.fa : COPY.en;

  const selectedAdapter = adapters.find((a) => a.id === selectedAdapterId) ?? adapters[0];
  const selectedPreset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];
  const isConnected = !selectedAdapter.isDhcp && selectedAdapter.currentIpv4Dns.length > 0;

  const appendLog = (level: LogLine['level'], message: string) => {
    setLogs((prev) => [
      ...prev.slice(-40),
      { id: `${Date.now()}-${Math.random()}`, time: nowStamp(), level, message },
    ]);
    window.requestAnimationFrame(() => {
      if (terminalScrollRef.current) {
        terminalScrollRef.current.scrollTop = terminalScrollRef.current.scrollHeight;
      }
    });
  };

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return presets.filter((p) => {
      if (filterCat === 'Global' && p.category !== 'Global') return false;
      if (filterCat === 'IranFriendly' && p.category !== 'IranFriendly') return false;
      if (filterCat === 'favorites' && !p.isFavorite && !p.isCustom) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.primaryIpv4.includes(q) ||
        p.secondaryIpv4.includes(q)
      );
    });
  }, [presets, filterCat, searchQuery]);

  const customProfiles = useMemo(() => presets.filter((p) => p.isCustom), [presets]);

  const applyDnsToAdapter = (preset: DnsPresetItem) => {
    const ipv4List = [preset.primaryIpv4];
    if (preset.secondaryIpv4) ipv4List.push(preset.secondaryIpv4);
    const ipv6List = preset.primaryIpv6 ? [preset.primaryIpv6] : [];

    setAdapters((prev) =>
      prev.map((a) =>
        a.id === selectedAdapter.id
          ? { ...a, isDhcp: false, currentIpv4Dns: ipv4List, currentIpv6Dns: ipv6List }
          : a
      )
    );
    const dohNote = enableDoh && preset.dohTemplate ? ' (DoH)' : '';
    appendLog('success', `DNS set to ${preset.primaryIpv4}${dohNote}`);
  };

  const resetAdapterToDhcp = () => {
    setAdapters((prev) =>
      prev.map((a) =>
        a.id === selectedAdapter.id
          ? { ...a, isDhcp: true, currentIpv4Dns: [], currentIpv6Dns: [] }
          : a
      )
    );
    appendLog('success', `DNS reset to DHCP on ${selectedAdapter.name}`);
  };

  const handleToggleConnect = () => {
    if (isConnected) {
      resetAdapterToDhcp();
    } else if (selectedPreset) {
      applyDnsToAdapter(selectedPreset);
    }
  };

  const handleBenchmarkAll = () => {
    if (isBenchmarking) return;
    setIsBenchmarking(true);
    appendLog('info', `Benchmarking ${presets.length} DNS servers...`);

    window.setTimeout(() => {
      const updated = presets.map((p) => ({
        ...p,
        latencyMs: measureDeterministicLatency(p),
      }));
      setPresets(updated);
      const fastest = findFastestPreset(updated);
      if (fastest) {
        setSelectedPresetId(fastest.id);
        appendLog('success', `Fastest DNS: ${fastest.name} (${fastest.latencyMs} ms)`);
      }
      setIsBenchmarking(false);
    }, 320);
  };

  const handlePingSingle = (preset: DnsPresetItem) => {
    const latency = measureDeterministicLatency(preset);
    setPresets((prev) => prev.map((p) => (p.id === preset.id ? { ...p, latencyMs: latency } : p)));
    appendLog('info', `Ping ${preset.name} (${preset.primaryIpv4}): ${latency} ms`);
  };

  const handleVerifyLeak = () => {
    const target = selectedAdapter.currentIpv4Dns[0] ?? '1.1.1.1';
    const ms = selectedPreset ? measureDeterministicLatency(selectedPreset) : 18;
    appendLog('success', `Verified via ${target} -> 93.184.215.14 (${ms} ms)`);
  };

  const handleRestoreBackup = () => {
    setAdapters(INITIAL_ADAPTERS);
    appendLog('success', 'Restored original DNS backup settings');
  };

  const handleCopyLogs = async () => {
    const text = logs
      .map((l) => {
        const glyph = l.level === 'success' ? '✔' : l.level === 'warning' ? '!' : l.level === 'error' ? '✖' : '•';
        return `> [${l.time}] ${l.message} ${glyph}`;
      })
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be restricted in headless mode
    }
    setCopiedLogs(true);
    window.setTimeout(() => setCopiedLogs(false), 1500);
  };

  const openAddProfile = () => {
    setEditingId(null);
    setFormName('');
    setFormPrimary4('');
    setFormSecondary4('');
    setFormPrimary6('');
    setFormSecondary6('');
    setFormDoh('');
    setFormError(null);
    setShowEditor(true);
  };

  const openEditProfile = (profile: DnsPresetItem) => {
    setEditingId(profile.id);
    setFormName(profile.name);
    setFormPrimary4(profile.primaryIpv4);
    setFormSecondary4(profile.secondaryIpv4);
    setFormPrimary6(profile.primaryIpv6);
    setFormSecondary6(profile.secondaryIpv6);
    setFormDoh(profile.dohTemplate);
    setFormError(null);
    setShowEditor(true);
  };

  const handleSaveProfile = () => {
    const err = validateProfileInput({
      name: formName,
      primaryIpv4: formPrimary4,
      secondaryIpv4: formSecondary4,
      primaryIpv6: formPrimary6,
      secondaryIpv6: formSecondary6,
      dohTemplate: formDoh,
    });
    if (err) {
      setFormError(err);
      return;
    }

    const badge = formName.trim().slice(0, 2).toUpperCase() || 'DN';
    if (editingId) {
      setPresets((prev) =>
        prev.map((p) =>
          p.id === editingId
            ? {
                ...p,
                name: formName.trim(),
                primaryIpv4: formPrimary4.trim(),
                secondaryIpv4: formSecondary4.trim(),
                primaryIpv6: formPrimary6.trim(),
                secondaryIpv6: formSecondary6.trim(),
                dohTemplate: formDoh.trim(),
                badgeText: badge,
              }
            : p
        )
      );
      appendLog('success', `Updated profile '${formName.trim()}'`);
    } else {
      const id = `custom-${Date.now()}`;
      const newProfile: DnsPresetItem = {
        id,
        name: formName.trim(),
        subtitle: 'Custom DNS profile',
        primaryIpv4: formPrimary4.trim(),
        secondaryIpv4: formSecondary4.trim(),
        primaryIpv6: formPrimary6.trim(),
        secondaryIpv6: formSecondary6.trim(),
        dohTemplate: formDoh.trim(),
        category: 'Custom',
        badgeText: badge,
        accentHex: '#22D3EE',
        isFavorite: true,
        isCustom: true,
        latencyMs: null,
      };
      setPresets((prev) => [...prev, newProfile]);
      setSelectedPresetId(id);
      appendLog('success', `Saved profile '${newProfile.name}' (${newProfile.primaryIpv4})`);
    }
    setShowEditor(false);
  };

  const handleDeleteProfile = (profile: DnsPresetItem) => {
    setPresets((prev) => prev.filter((p) => p.id !== profile.id));
    if (selectedPresetId === profile.id) {
      setSelectedPresetId('cloudflare');
    }
    appendLog('info', `Deleted profile '${profile.name}'`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(customProfiles, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'oracle-dns-profiles.json';
    a.click();
    URL.revokeObjectURL(url);
    appendLog('success', `Exported ${customProfiles.length} custom profile(s)`);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<DnsPresetItem>[];
      const valid = parsed.filter((p) => p.primaryIpv4 && !validateProfileInput({
        name: p.name ?? 'Imported',
        primaryIpv4: p.primaryIpv4,
        secondaryIpv4: p.secondaryIpv4 ?? '',
        primaryIpv6: p.primaryIpv6 ?? '',
        secondaryIpv6: p.secondaryIpv6 ?? '',
        dohTemplate: p.dohTemplate ?? '',
      }));
      const normalized: DnsPresetItem[] = valid.map((p, idx) => ({
        id: p.id || `import-${Date.now()}-${idx}`,
        name: p.name || 'Imported DNS',
        subtitle: 'Imported profile',
        primaryIpv4: p.primaryIpv4!,
        secondaryIpv4: p.secondaryIpv4 || '',
        primaryIpv6: p.primaryIpv6 || '',
        secondaryIpv6: p.secondaryIpv6 || '',
        dohTemplate: p.dohTemplate || '',
        category: 'Custom',
        badgeText: (p.name || 'IM').slice(0, 2).toUpperCase(),
        accentHex: '#22D3EE',
        isFavorite: true,
        isCustom: true,
        latencyMs: null,
      }));
      setPresets((prev) => [...prev, ...normalized]);
      appendLog('success', `Imported ${normalized.length} profile(s) from JSON`);
    } catch {
      appendLog('error', 'Failed to parse imported JSON file');
    } finally {
      e.target.value = '';
    }
  };

  const bgPrimary = isDarkWindow ? 'bg-[#0B0D10] text-slate-100 border-[#242C3A]' : 'bg-[#F4F6F9] text-slate-900 border-slate-300';
  const bgSurface = isDarkWindow ? 'bg-[#12161D] border-[#242C3A]' : 'bg-white border-slate-200';
  const bgElevated = isDarkWindow ? 'bg-[#171C26]' : 'bg-slate-100';
  const textMuted = isDarkWindow ? 'text-slate-400' : 'text-slate-500';
  const accentText = isDarkWindow ? 'text-cyan-400' : 'text-cyan-700';

  const statusText = isConnected
    ? `${t.connectedPrefix} · ${selectedPreset?.name ?? selectedAdapter.currentIpv4Dns[0]}`
    : t.dhcpStatus;

  return (
    <div
      dir={isPersian ? 'rtl' : 'ltr'}
      data-testid="oracle-desktop-window"
      className={`relative w-[420px] h-[640px] rounded-[12px] border shadow-2xl flex flex-col p-3.5 select-none overflow-hidden transition-colors duration-200 ${
        isPersian ? 'font-persian' : ''
      } ${bgPrimary}`}
    >
      {/* 1. Custom Window Title Bar */}
      <div className="flex items-center justify-between h-8 mb-1.5 shrink-0">
        <div className="flex items-center gap-2">
          <OracleLogo size={20} />
          <span className="font-display font-bold text-sm tracking-tight">{t.appTitle}</span>
          <span className={`font-mono-code text-[10px] ${textMuted}`}>v1.0.0</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsDarkWindow((v) => !v)}
            aria-label="Toggle desktop window theme"
            className={`w-7 h-7 rounded-md flex items-center justify-center text-xs transition-colors ${
              isDarkWindow ? 'hover:bg-[#171C26] text-slate-400 hover:text-slate-100' : 'hover:bg-slate-200 text-slate-600'
            }`}
          >
            ◐
          </button>
          <button
            type="button"
            onClick={() => setIsPersian((v) => !v)}
            aria-label="Toggle English or Persian language"
            className={`px-2 h-7 rounded-md flex items-center justify-center text-[11px] font-mono-code transition-colors ${
              isDarkWindow ? 'hover:bg-[#171C26] text-slate-300' : 'hover:bg-slate-200 text-slate-700'
            }`}
          >
            {isPersian ? 'EN' : 'فا'}
          </button>
        </div>
      </div>

      {/* 2. Network Adapter & Live DNS Readout */}
      <div className={`rounded-[10px] border p-2.5 mb-2.5 shrink-0 ${bgSurface}`}>
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Network adapter"
            value={selectedAdapter.id}
            onChange={(e) => setSelectedAdapterId(e.target.value)}
            className={`flex-1 text-xs rounded-md px-2 py-1.5 border outline-none ${
              isDarkWindow
                ? 'bg-[#171C26] border-[#242C3A] text-slate-100'
                : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          >
            {adapters.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.kind} ({a.ipv4Address})
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Refresh adapters"
            onClick={() => appendLog('info', `Refreshed adapters (${adapters.length} active)`)}
            className={`px-2 py-1.5 rounded-md border text-xs transition-colors ${bgSurface} hover:border-cyan-400`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-800/40">
          <div>
            <div className={`text-[10px] ${textMuted}`}>{t.ipv4Dns}</div>
            <div
              dir="ltr"
              data-testid="live-ipv4-dns"
              className={`font-mono-code text-[11px] truncate text-start ${accentText}`}
            >
              {selectedAdapter.currentIpv4Dns.length > 0
                ? selectedAdapter.currentIpv4Dns.join(' · ')
                : 'Auto (DHCP)'}
            </div>
          </div>
          <div>
            <div className={`text-[10px] ${textMuted}`}>{t.ipv6Dns}</div>
            <div dir="ltr" className={`font-mono-code text-[11px] truncate text-start ${textMuted}`}>
              {selectedAdapter.currentIpv6Dns[0] ?? 'Auto (DHCP)'}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Central Connect Power Button & Status */}
      <div className="flex items-center gap-3.5 mb-2.5 px-1 shrink-0">
        <button
          type="button"
          data-testid="power-connect-btn"
          aria-label={isConnected ? 'Disconnect DNS' : 'Connect DNS'}
          onClick={handleToggleConnect}
          className={`relative w-[68px] h-[68px] rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer ${
            isConnected
              ? 'border-emerald-500 bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.28)]'
              : isDarkWindow
                ? 'border-[#242C3A] bg-[#12161D] hover:border-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                : 'border-slate-300 bg-white hover:border-cyan-600'
          }`}
        >
          {isConnected && (
            <span className="absolute inset-0 rounded-full border border-emerald-400 animate-ping opacity-30" />
          )}
          <Power className={`w-6 h-6 ${isConnected ? 'text-emerald-400' : accentText}`} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isConnected ? 'bg-emerald-500' : 'bg-slate-500'
              }`}
            />
            <span data-testid="connection-status-text" className="font-mono-code text-[11px] font-semibold truncate">
              {statusText}
            </span>
          </div>
          <div className="font-display font-bold text-sm truncate mt-0.5">
            {selectedPreset?.name ?? '—'}
          </div>
          <div dir="ltr" className={`font-mono-code text-[11px] truncate text-start ${textMuted}`}>
            {selectedPreset
              ? selectedPreset.secondaryIpv4
                ? `${selectedPreset.primaryIpv4} / ${selectedPreset.secondaryIpv4}`
                : selectedPreset.primaryIpv4
              : '—'}
          </div>

          <label className="flex items-center gap-2 mt-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={enableDoh}
              onChange={(e) => {
                setEnableDoh(e.target.checked);
                appendLog('info', e.target.checked ? 'Windows 11 DoH enabled' : 'DoH disabled');
              }}
              className="accent-cyan-400 w-3.5 h-3.5"
            />
            <span className={`text-[11px] ${textMuted}`}>{t.dohLabel}</span>
          </label>
        </div>
      </div>

      {/* 4. Quick Action Bar + Navigation Tabs */}
      <div className="grid grid-cols-[1.28fr_0.86fr_0.88fr_0.98fr] gap-1.5 mb-2 shrink-0">
        <button
          type="button"
          onClick={handleBenchmarkAll}
          disabled={isBenchmarking}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg border text-[10.5px] font-medium whitespace-nowrap transition-colors ${bgSurface} hover:border-cyan-400`}
        >
          <Zap className="w-3 h-3 text-cyan-400 shrink-0" />
          <span>{t.findFastest}</span>
        </button>
        <button
          type="button"
          onClick={() => appendLog('success', 'DNS resolver cache flushed (ipconfig /flushdns)')}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg border text-[10.5px] font-medium whitespace-nowrap transition-colors ${bgSurface} hover:border-cyan-400`}
        >
          <RefreshCw className="w-3 h-3 shrink-0" />
          <span>{t.flush}</span>
        </button>
        <button
          type="button"
          onClick={resetAdapterToDhcp}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg border text-[10.5px] font-medium whitespace-nowrap transition-colors ${bgSurface} hover:border-cyan-400`}
        >
          <RotateCcw className="w-3 h-3 shrink-0" />
          <span>{t.dhcp}</span>
        </button>
        <button
          type="button"
          onClick={handleVerifyLeak}
          className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-lg border text-[10.5px] font-medium whitespace-nowrap transition-colors ${bgSurface} hover:border-cyan-400`}
        >
          <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
          <span>{t.verify}</span>
        </button>
      </div>

      <div className={`grid grid-cols-3 p-0.5 rounded-lg border mb-2 shrink-0 ${bgSurface}`}>
        {(
          [
            ['dns', t.tabDns],
            ['profiles', t.tabProfiles],
            ['settings', t.tabSettings],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveNav(key)}
            className={`py-1 rounded-md text-xs font-semibold transition-colors ${
              activeNav === key ? `${bgElevated} ${accentText}` : textMuted
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 5. Main Tab Viewport */}
      <div className="flex-1 min-h-0 flex flex-col mb-2 overflow-hidden">
        {activeNav === 'dns' && (
          <>
            <div className="flex items-center gap-1 mb-1.5 shrink-0">
              <div className="flex items-center gap-1 flex-1 min-w-0">
                {(
                  [
                    ['all', t.all],
                    ['Global', t.global],
                    ['IranFriendly', t.iran],
                    ['favorites', t.fav],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCat(cat)}
                    className={`px-2 py-1 rounded-md text-[10.5px] font-medium whitespace-nowrap border transition-colors ${
                      filterCat === cat
                        ? 'border-cyan-400/70 text-cyan-400 bg-cyan-400/10'
                        : `${bgSurface} ${textMuted}`
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label="Filter DNS presets"
                className={`w-20 text-[11px] px-2 py-1 rounded-md border outline-none ${
                  isDarkWindow
                    ? 'bg-[#12161D] border-[#242C3A] text-slate-100'
                    : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
              {filteredPresets.map((preset) => {
                const isSelected = preset.id === selectedPreset?.id;
                const latencyColor =
                  preset.latencyMs === null
                    ? textMuted
                    : preset.latencyMs <= 30
                      ? 'text-emerald-400'
                      : preset.latencyMs <= 60
                        ? 'text-amber-400'
                        : 'text-rose-400';

                return (
                  <div
                    key={preset.id}
                    className={`flex items-center gap-2.5 p-2 rounded-lg border transition-colors ${
                      isSelected
                        ? isDarkWindow
                          ? 'bg-[#171C26] border-cyan-400'
                          : 'bg-cyan-50/70 border-cyan-600'
                        : `${bgSurface} hover:border-slate-500`
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedPresetId(preset.id)}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-start cursor-pointer"
                    >
                      <span
                        className="w-7 h-7 rounded-md border flex items-center justify-center font-mono-code text-[10px] font-bold shrink-0"
                        style={{ borderColor: preset.accentHex, color: preset.accentHex }}
                      >
                        {preset.badgeText}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">{preset.name}</div>
                        <div dir="ltr" className={`font-mono-code text-[10.5px] truncate text-start ${textMuted}`}>
                          {preset.secondaryIpv4
                            ? `${preset.primaryIpv4} / ${preset.secondaryIpv4}`
                            : preset.primaryIpv4}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      dir="ltr"
                      onClick={() => handlePingSingle(preset)}
                      className={`font-mono-code text-[10.5px] font-semibold px-1.5 py-0.5 rounded hover:bg-slate-700/30 ${latencyColor}`}
                      title="Ping DNS server"
                    >
                      {preset.latencyMs !== null ? `${preset.latencyMs} ms` : '--'}
                    </button>

                    <button
                      type="button"
                      aria-label={`Favorite ${preset.name}`}
                      onClick={() =>
                        setPresets((prev) =>
                          prev.map((p) => (p.id === preset.id ? { ...p, isFavorite: !p.isFavorite } : p))
                        )
                      }
                      className="p-0.5 text-slate-500 hover:text-amber-400"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${preset.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {activeNav === 'profiles' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="grid grid-cols-3 gap-1.5 mb-2 shrink-0">
              <button
                type="button"
                onClick={openAddProfile}
                className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border text-[11px] font-medium ${bgSurface} hover:border-cyan-400`}
              >
                <Plus className="w-3.5 h-3.5 text-cyan-400" />
                <span>{t.addProfile}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border text-[11px] font-medium ${bgSurface} hover:border-cyan-400`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.importJson}</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border text-[11px] font-medium ${bgSurface} hover:border-cyan-400`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.exportJson}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5">
              {customProfiles.length === 0 ? (
                <div className={`h-full rounded-lg border border-dashed flex flex-col items-center justify-center p-4 text-center ${bgSurface}`}>
                  <p className={`text-xs ${textMuted}`}>No custom profiles saved yet.</p>
                  <button
                    type="button"
                    onClick={openAddProfile}
                    className="mt-2 px-3 py-1.5 rounded-md bg-cyan-500/15 text-cyan-400 text-xs font-medium hover:bg-cyan-500/25"
                  >
                    + Create Custom Profile
                  </button>
                </div>
              ) : (
                customProfiles.map((profile) => (
                  <div
                    key={profile.id}
                    className={`flex items-center justify-between p-2.5 rounded-lg border ${bgSurface}`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPresetId(profile.id);
                        setActiveNav('dns');
                      }}
                      className="text-start min-w-0 flex-1"
                    >
                      <div className="text-xs font-semibold truncate">{profile.name}</div>
                      <div className={`font-mono-code text-[11px] ${accentText}`}>
                        {profile.primaryIpv4}
                        {profile.secondaryIpv4 ? ` / ${profile.secondaryIpv4}` : ''}
                      </div>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${profile.name}`}
                        onClick={() => openEditProfile(profile)}
                        className="p-1.5 rounded hover:bg-slate-700/30 text-slate-400 hover:text-cyan-400"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${profile.name}`}
                        onClick={() => handleDeleteProfile(profile)}
                        className="p-1.5 rounded hover:bg-slate-700/30 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeNav === 'settings' && (
          <div className="flex-1 overflow-y-auto space-y-2">
            <div className={`rounded-lg border p-2.5 space-y-2 text-xs ${bgSurface}`}>
              {[
                [t.startWin, startWithWindows, setStartWithWindows],
                [t.startMin, startMinimized, setStartMinimized],
                [t.autoApply, autoApplyLast, setAutoApplyLast],
                [t.autoUpdate, autoUpdate, setAutoUpdate],
                [t.darkTheme, isDarkWindow, setIsDarkWindow],
                [t.persianLang, isPersian, setIsPersian],
              ].map(([label, val, setter]) => (
                <label key={String(label)} className="flex items-center justify-between cursor-pointer">
                  <span>{String(label)}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)}
                    className="accent-cyan-400 w-3.5 h-3.5"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleRestoreBackup}
                className={`py-2 px-2 rounded-lg border text-[11px] font-medium ${bgSurface} hover:border-cyan-400`}
              >
                {t.restoreBackup}
              </button>
              <button
                type="button"
                onClick={() => appendLog('success', 'Oracle v1.0.0 is up to date (GitHub Releases)')}
                className={`py-2 px-2 rounded-lg border text-[11px] font-medium ${bgSurface} hover:border-cyan-400`}
              >
                {t.checkUpdates}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 6. Mini Terminal Log Panel */}
      <div className="h-[92px] rounded-[9px] bg-[#07090C] border border-[#242C3A] p-2 flex flex-col shrink-0">
        <div className="flex items-center justify-between mb-1">
          <span className="font-mono-code text-[9.5px] font-bold text-slate-500">{t.terminalTitle}</span>
          <button
            type="button"
            onClick={handleCopyLogs}
            className="flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-300"
          >
            {copiedLogs ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{t.copyLogs}</span>
          </button>
        </div>
        <div
          ref={terminalScrollRef}
          dir="ltr"
          data-testid="terminal-log-panel"
          className="flex-1 overflow-y-auto font-mono-code text-[10px] space-y-0.5"
        >
          {logs.map((entry) => {
            const color =
              entry.level === 'success'
                ? 'text-emerald-400'
                : entry.level === 'warning'
                  ? 'text-amber-400'
                  : entry.level === 'error'
                    ? 'text-rose-400'
                    : 'text-slate-400';
            const glyph =
              entry.level === 'success' ? '✔' : entry.level === 'warning' ? '!' : entry.level === 'error' ? '✖' : '•';
            return (
              <div key={entry.id} className={`truncate ${color}`}>
                &gt; [{entry.time}] {entry.message} {glyph}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Profile Modal Overlay */}
      {showEditor && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center p-4 z-20">
          <div className={`w-full rounded-xl border p-4 space-y-2.5 ${bgPrimary}`}>
            <div className="font-display font-bold text-sm">
              {editingId ? 'Edit Custom Profile' : 'New Custom DNS Profile'}
            </div>
            <div>
              <label className={`block text-[11px] mb-0.5 ${textMuted}`}>Profile Name *</label>
              <input
                type="text"
                aria-label="Profile Name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., Office Resolver"
                className={`w-full px-2.5 py-1.5 rounded-md border text-xs outline-none ${bgSurface}`}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`block text-[11px] mb-0.5 ${textMuted}`}>Primary IPv4 *</label>
                <input
                  type="text"
                  aria-label="Primary IPv4"
                  value={formPrimary4}
                  onChange={(e) => setFormPrimary4(e.target.value)}
                  placeholder="1.1.1.1"
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs font-mono-code outline-none ${bgSurface}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] mb-0.5 ${textMuted}`}>Secondary IPv4</label>
                <input
                  type="text"
                  aria-label="Secondary IPv4"
                  value={formSecondary4}
                  onChange={(e) => setFormSecondary4(e.target.value)}
                  placeholder="1.0.0.1"
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs font-mono-code outline-none ${bgSurface}`}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={`block text-[11px] mb-0.5 ${textMuted}`}>Primary IPv6</label>
                <input
                  type="text"
                  aria-label="Primary IPv6"
                  value={formPrimary6}
                  onChange={(e) => setFormPrimary6(e.target.value)}
                  placeholder="2606:4700::1111"
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs font-mono-code outline-none ${bgSurface}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] mb-0.5 ${textMuted}`}>Secondary IPv6</label>
                <input
                  type="text"
                  aria-label="Secondary IPv6"
                  value={formSecondary6}
                  onChange={(e) => setFormSecondary6(e.target.value)}
                  placeholder="2606:4700::1001"
                  className={`w-full px-2.5 py-1.5 rounded-md border text-xs font-mono-code outline-none ${bgSurface}`}
                />
              </div>
            </div>
            <div>
              <label className={`block text-[11px] mb-0.5 ${textMuted}`}>DoH HTTPS URL (Optional)</label>
              <input
                type="text"
                aria-label="DoH HTTPS URL"
                value={formDoh}
                onChange={(e) => setFormDoh(e.target.value)}
                placeholder="https://dns.google/dns-query"
                className={`w-full px-2.5 py-1.5 rounded-md border text-xs font-mono-code outline-none ${bgSurface}`}
              />
            </div>

            {formError && (
              <div data-testid="profile-validation-error" className="text-[11px] text-rose-400">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className={`py-1.5 rounded-md border text-xs ${bgSurface}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                className="py-1.5 rounded-md bg-cyan-400 text-[#0B0D10] font-semibold text-xs hover:bg-cyan-300"
              >
                Save Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
