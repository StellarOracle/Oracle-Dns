import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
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

interface OracleDesktopWindowProps {
  selectedPresetId?: string;
  onSelectPreset?: (id: string) => void;
}

const COPY = {
  appTitle: 'Oracle',
  tabDns: 'DNS Servers',
  tabProfiles: 'Profiles',
  tabSettings: 'Settings',
  findFastest: 'Fastest',
  flush: 'Flush',
  dhcp: 'DHCP',
  verify: 'Verify',
  dohShort: 'DoH',
  all: 'All',
  global: 'Global',
  iran: 'Bypass',
  fav: 'Saved',
  searchPlaceholder: 'Search DNS...',
  addProfile: '+ Add Profile',
  importJson: 'Import',
  exportJson: 'Export',
  restoreBackup: 'Restore Backup',
  checkUpdates: 'Check Updates',
  copyLogs: 'Copy',
  clearLogs: 'Clear',
  startWin: 'Start with Windows',
  startMin: 'Start minimized to tray',
  autoApply: 'Auto-apply last DNS on launch',
  autoUpdate: 'Check GitHub Releases on launch',
  connectedPrefix: 'CONNECTED',
  dhcpStatus: 'AUTOMATIC (DHCP)',
  activityTitle: 'Activity',
  dnsLabel: 'DNS',
};

function nowStamp(): string {
  return new Date().toTimeString().slice(0, 8);
}

export function OracleDesktopWindow({
  selectedPresetId: controlledPresetId,
  onSelectPreset,
}: OracleDesktopWindowProps = {}) {
  const [adapters, setAdapters] = useState<AdapterItem[]>(INITIAL_ADAPTERS);
  const [selectedAdapterId, setSelectedAdapterId] = useState<string>(INITIAL_ADAPTERS[0].id);
  const [presets, setPresets] = useState<DnsPresetItem[]>(BUILT_IN_PRESETS);
  const [internalPresetId, setInternalPresetId] = useState<string>('cloudflare');
  const [activeNav, setActiveNav] = useState<'dns' | 'profiles' | 'settings'>('dns');
  const [filterCat, setFilterCat] = useState<'all' | 'Global' | 'IranFriendly' | 'favorites'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [enableDoh, setEnableDoh] = useState(true);
  const [startWithWindows, setStartWithWindows] = useState(false);
  const [startMinimized, setStartMinimized] = useState(false);
  const [autoApplyLast, setAutoApplyLast] = useState(false);
  const [autoUpdate, setAutoUpdate] = useState(true);
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const [testingIds, setTestingIds] = useState<Record<string, boolean>>({});
  const [copiedLogs, setCopiedLogs] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateBanner, setUpdateBanner] = useState<{
    version: string;
    downloadUrl: string | null;
    assetName: string | null;
    releaseUrl: string;
  } | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);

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
  const t = COPY;

  useEffect(() => {
    if (controlledPresetId) {
      setInternalPresetId(controlledPresetId);
    }
  }, [controlledPresetId]);

  const selectPreset = (id: string) => {
    setInternalPresetId(id);
    onSelectPreset?.(id);
  };

  const selectedAdapter = adapters.find((a) => a.id === selectedAdapterId) ?? adapters[0];
  const selectedPreset = presets.find((p) => p.id === internalPresetId) ?? presets[0] ?? null;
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
        selectPreset(fastest.id);
        appendLog('success', `Fastest DNS: ${fastest.name} (${fastest.latencyMs} ms)`);
      }
      setIsBenchmarking(false);
    }, 320);
  };

  const handlePingSingle = (preset: DnsPresetItem) => {
    if (testingIds[preset.id]) return;
    setTestingIds((prev) => ({ ...prev, [preset.id]: true }));
    window.setTimeout(() => {
      const latency = measureDeterministicLatency(preset);
      setPresets((prev) => prev.map((p) => (p.id === preset.id ? { ...p, latencyMs: latency } : p)));
      setTestingIds((prev) => ({ ...prev, [preset.id]: false }));
      appendLog('info', `Ping ${preset.name} (${preset.primaryIpv4}): ${latency} ms`);
    }, 180);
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

  const handleCheckUpdates = async () => {
    if (isCheckingUpdate || downloadProgress !== null) return;
    setIsCheckingUpdate(true);
    appendLog('info', 'Checking GitHub Releases...');

    try {
      let releaseData: {
        tag_name?: string;
        html_url?: string;
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      } | null = null;

      const latestRes = await fetch(
        'https://api.github.com/repos/StellarOracle/Oracle-Dns/releases/latest',
        { headers: { Accept: 'application/vnd.github+json' } }
      );

      if (latestRes.status === 404) {
        const listRes = await fetch(
          'https://api.github.com/repos/StellarOracle/Oracle-Dns/releases?per_page=1',
          { headers: { Accept: 'application/vnd.github+json' } }
        );
        if (!listRes.ok) {
          appendLog('warning', 'Unable to reach GitHub Releases.');
          return;
        }
        const list = (await listRes.json()) as Array<typeof releaseData>;
        if (!Array.isArray(list) || list.length === 0) {
          setUpdateBanner(null);
          appendLog('info', 'No releases published on GitHub yet.');
          return;
        }
        releaseData = list[0];
      } else if (!latestRes.ok) {
        appendLog('warning', 'Unable to reach GitHub Releases.');
        return;
      } else {
        releaseData = await latestRes.json();
      }

      const rawTag = (releaseData?.tag_name ?? '1.0.0').replace(/^v/i, '').trim();
      const currentParts = [1, 0, 0];
      const latestParts = rawTag.split('-')[0].split('.').map((n) => Number.parseInt(n, 10) || 0);
      const isNewer =
        latestParts[0] > currentParts[0] ||
        (latestParts[0] === currentParts[0] && (latestParts[1] ?? 0) > currentParts[1]) ||
        (latestParts[0] === currentParts[0] &&
          (latestParts[1] ?? 0) === currentParts[1] &&
          (latestParts[2] ?? 0) > currentParts[2]);

      const assets = releaseData?.assets ?? [];
      const exeAsset =
        assets.find((a) => a.name?.toLowerCase() === 'oracle.exe') ??
        assets.find((a) => a.name?.toLowerCase().endsWith('.exe'));

      if (isNewer) {
        setUpdateBanner({
          version: rawTag,
          downloadUrl: exeAsset?.browser_download_url ?? null,
          assetName: exeAsset?.name ?? null,
          releaseUrl: releaseData?.html_url ?? 'https://github.com/StellarOracle/Oracle-Dns/releases',
        });
        appendLog('success', `New version available: v${rawTag}`);
      } else {
        setUpdateBanner(null);
        appendLog('success', 'Oracle v1.0.0 is up to date');
      }
    } catch {
      appendLog('warning', 'Unable to reach GitHub Releases.');
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleDownloadUpdate = () => {
    if (!updateBanner || downloadProgress !== null) return;

    if (updateBanner.downloadUrl) {
      setDownloadProgress(15);
      appendLog('info', `Downloading ${updateBanner.assetName ?? 'update'}...`);
      const a = document.createElement('a');
      a.href = updateBanner.downloadUrl;
      a.download = updateBanner.assetName ?? `Oracle-v${updateBanner.version}.exe`;
      a.rel = 'noopener noreferrer';
      a.click();
      window.setTimeout(() => setDownloadProgress(100), 300);
      window.setTimeout(() => {
        setDownloadProgress(null);
        appendLog('success', `Download started for ${updateBanner.assetName ?? `v${updateBanner.version}`}`);
      }, 900);
      return;
    }

    appendLog('info', `Release page: ${updateBanner.releaseUrl}`);
  };

  const handleCopyLogs = async () => {
    if (logs.length === 0) return;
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

  const handleClearLogs = () => {
    setLogs([]);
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
        accentHex: '#38BDF8',
        isFavorite: true,
        isCustom: true,
        latencyMs: null,
      };
      setPresets((prev) => [...prev, newProfile]);
      selectPreset(id);
      appendLog('success', `Saved profile '${newProfile.name}' (${newProfile.primaryIpv4})`);
    }
    setShowEditor(false);
  };

  const handleDeletePreset = (preset: DnsPresetItem) => {
    setPresets((prev) => {
      const next = prev.filter((p) => p.id !== preset.id);
      if (internalPresetId === preset.id) {
        const fallbackId = next[0]?.id ?? '';
        setInternalPresetId(fallbackId);
        onSelectPreset?.(fallbackId);
      }
      return next;
    });
    appendLog('info', `Deleted DNS '${preset.name}'`);
  };

  const handleDeleteProfile = (profile: DnsPresetItem) => {
    handleDeletePreset(profile);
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
      const valid = parsed.filter(
        (p) =>
          p.primaryIpv4 &&
          !validateProfileInput({
            name: p.name ?? 'Imported',
            primaryIpv4: p.primaryIpv4,
            secondaryIpv4: p.secondaryIpv4 ?? '',
            primaryIpv6: p.primaryIpv6 ?? '',
            secondaryIpv6: p.secondaryIpv6 ?? '',
            dohTemplate: p.dohTemplate ?? '',
          })
      );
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
        accentHex: '#38BDF8',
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

  const statusText = isConnected
    ? `${t.connectedPrefix} · ${selectedPreset?.name ?? selectedAdapter.currentIpv4Dns[0]}`
    : t.dhcpStatus;

  return (
    <div
      data-testid="oracle-desktop-window"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 90% 42% at 50% 22%, rgba(56, 189, 248, 0.08), transparent 72%)',
      }}
      className="relative w-[420px] h-[640px] rounded-[14px] bg-[#0E1015] text-[#F3F5F8] border border-[#202634] shadow-[0_24px_64px_rgba(0,0,0,0.65)] flex flex-col p-3.5 select-none overflow-hidden"
    >
      {/* 1. Minimalist Window Header */}
      <div className="flex items-center justify-between h-7 mb-2 shrink-0">
        <div className="flex items-center gap-2">
          <OracleLogo size={22} />
          <span className="font-display font-bold text-[14px] tracking-tight text-[#F3F5F8]">
            {t.appTitle}
          </span>
        </div>

        <span className="font-mono-code text-[10px] text-[#636D80] tracking-wider uppercase">
          v1.0
        </span>
      </div>

      {/* 2. Unified Network Adapter & Live DNS Strip */}
      <div className="rounded-[11px] bg-[#151922] border border-[#202634] px-3 py-2 mb-2.5 shrink-0">
        <div className="relative flex items-center gap-2">
          <select
            aria-label="Network adapter"
            value={selectedAdapter.id}
            onChange={(e) => setSelectedAdapterId(e.target.value)}
            style={{ colorScheme: 'dark' }}
            className="flex-1 min-w-0 appearance-none bg-[#1A202B] hover:bg-[#1E2532] border border-[#263044] focus:border-[#38BDF8] rounded-lg pl-2.5 pr-7 py-1.5 text-xs font-medium text-[#F3F5F8] outline-none cursor-pointer truncate transition-colors"
          >
            {adapters.map((a) => (
              <option key={a.id} value={a.id} className="bg-[#151922] text-[#F3F5F8]">
                {a.name} · {a.ipv4Address}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="w-3.5 h-3.5 text-[#9AA4B5] pointer-events-none absolute right-10 top-1/2 -translate-y-1/2"
          />
          <button
            type="button"
            aria-label="Refresh adapters"
            onClick={() => appendLog('info', `Refreshed adapters (${adapters.length} active)`)}
            className="w-6 h-6 rounded-md flex items-center justify-center text-[#9AA4B5] hover:bg-[#1C222E] hover:text-[#F3F5F8] transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-[#202634]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-semibold text-[#636D80] shrink-0">{t.dnsLabel}</span>
            <span
              dir="ltr"
              data-testid="live-ipv4-dns"
              className={`font-mono-code text-[11px] truncate ${
                isConnected ? 'text-emerald-400' : 'text-[#38BDF8]'
              }`}
            >
              {selectedAdapter.currentIpv4Dns.length > 0
                ? selectedAdapter.currentIpv4Dns.join(' · ')
                : 'Auto (DHCP)'}
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={enableDoh}
            aria-label="DNS over HTTPS (Win 11)"
            onClick={() => {
              const next = !enableDoh;
              setEnableDoh(next);
              appendLog('info', next ? 'Windows 11 DoH enabled' : 'DoH disabled');
            }}
            className="flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span className="text-[10px] font-semibold text-[#9AA4B5]">{t.dohShort}</span>
            <span
              className={`relative w-7 h-4 rounded-full transition-colors border ${
                enableDoh
                  ? 'bg-[#38BDF8]/20 border-[#38BDF8]/70'
                  : 'bg-[#1C222E] border-[#262E3F]'
              }`}
            >
              <span
                className={`absolute top-[2px] w-2.5 h-2.5 rounded-full transition-transform ${
                  enableDoh
                    ? 'left-[14px] bg-[#38BDF8]'
                    : 'left-[2px] bg-[#636D80]'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* 3. Centered Hero Power Control */}
      <div className="flex flex-col items-center py-1 mb-2.5 shrink-0">
        <button
          type="button"
          data-testid="power-connect-btn"
          aria-label={isConnected ? 'Disconnect DNS' : 'Connect DNS'}
          onClick={handleToggleConnect}
          className={`relative w-[74px] h-[74px] rounded-full border-[1.5px] flex items-center justify-center transition-all duration-200 cursor-pointer ${
            isConnected
              ? 'border-emerald-400/80 bg-emerald-500/12 shadow-[0_0_30px_rgba(52,211,153,0.22)]'
              : 'border-[#2A3346] bg-gradient-to-b from-[#1E2534] to-[#12161F] shadow-[0_10px_24px_rgba(0,0,0,0.45)] hover:border-[#38BDF8]/80'
          }`}
        >
          {isConnected && (
            <span className="absolute inset-[-4px] rounded-full border border-emerald-400/35 animate-ping" />
          )}
          <Power className={`w-6 h-6 transition-colors ${isConnected ? 'text-emerald-400' : 'text-[#38BDF8]'}`} />
        </button>

        <div className="flex items-center gap-1.5 mt-2">
          {isConnected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
          <span
            data-testid="connection-status-text"
            className={`font-mono-code text-[10px] font-semibold tracking-wider ${
              isConnected ? 'text-emerald-400' : 'text-[#9AA4B5]'
            }`}
          >
            {statusText}
          </span>
        </div>

        <div className="flex items-center gap-1.5 mt-0.5 max-w-full px-3">
          <span className="font-display font-semibold text-[13.5px] text-[#F3F5F8] truncate">
            {selectedPreset?.name ?? '—'}
          </span>
          <span className="text-[#636D80]" aria-hidden="true">
            ·
          </span>
          <span dir="ltr" className="font-mono-code text-[11.5px] text-[#9AA4B5] shrink-0">
            {selectedPreset?.primaryIpv4 ?? '—'}
          </span>
        </div>
      </div>

      {/* 4. Unified Action Toolbar + Minimal Underline Tabs */}
      <div className="mb-2 shrink-0 space-y-2">
        <div className="rounded-[9px] bg-[#151922] border border-[#202634] grid grid-cols-4 divide-x divide-[#202634] overflow-hidden">
          <button
            type="button"
            onClick={handleBenchmarkAll}
            disabled={isBenchmarking}
            className="flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium text-[#9AA4B5] hover:bg-[#1C222E] hover:text-[#F3F5F8] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Zap className="w-3 h-3 text-[#38BDF8] shrink-0" />
            <span>{t.findFastest}</span>
          </button>
          <button
            type="button"
            onClick={() => appendLog('success', 'DNS resolver cache flushed (ipconfig /flushdns)')}
            className="flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium text-[#9AA4B5] hover:bg-[#1C222E] hover:text-[#F3F5F8] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3 h-3 shrink-0" />
            <span>{t.flush}</span>
          </button>
          <button
            type="button"
            onClick={resetAdapterToDhcp}
            className="flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium text-[#9AA4B5] hover:bg-[#1C222E] hover:text-[#F3F5F8] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span>{t.dhcp}</span>
          </button>
          <button
            type="button"
            onClick={handleVerifyLeak}
            className="flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium text-[#9AA4B5] hover:bg-[#1C222E] hover:text-[#F3F5F8] transition-colors whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>{t.verify}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 border-b border-[#202634]">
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
              className={`py-1.5 text-[11.5px] font-semibold border-b-2 -mb-[1px] transition-colors cursor-pointer ${
                activeNav === key
                  ? 'border-[#38BDF8] text-[#F3F5F8]'
                  : 'border-transparent text-[#636D80] hover:text-[#9AA4B5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 5. Main Tab Viewport */}
      <div className="flex-1 min-h-0 flex flex-col mb-2 overflow-hidden">
        {activeNav === 'dns' && (
          <>
            <div className="flex items-center justify-between gap-2 mb-1.5 shrink-0">
              <div className="flex items-center gap-0.5 min-w-0">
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
                    className={`px-2 py-1 rounded-md text-[10.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      filterCat === cat
                        ? 'bg-[#1C222E] text-[#38BDF8]'
                        : 'text-[#636D80] hover:text-[#9AA4B5]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="relative w-[108px] shrink-0">
                <Search className="w-3 h-3 text-[#636D80] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label="Filter DNS presets"
                  className="w-full pl-6 pr-2 py-1 rounded-md bg-[#151922] border border-[#202634] text-[10.5px] text-[#F3F5F8] placeholder:text-[#636D80] outline-none focus:border-[#38BDF8]/70"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hidden rounded-[11px] bg-[#151922] border border-[#202634] divide-y divide-[#1D2330]">
              {filteredPresets.map((preset) => {
                const isSelected = preset.id === selectedPreset?.id;
                const latencyColor =
                  preset.latencyMs === null
                    ? 'text-[#636D80]'
                    : preset.latencyMs <= 30
                      ? 'text-emerald-400'
                      : preset.latencyMs <= 60
                        ? 'text-amber-400'
                        : 'text-rose-400';

                return (
                  <div
                    key={preset.id}
                    className={`flex items-center gap-2.5 px-3 py-2 transition-colors ${
                      isSelected ? 'bg-[#1C2332]' : 'hover:bg-[#191F2B]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectPreset(preset.id)}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-start cursor-pointer"
                    >
                      <span
                        className="w-[3px] h-5 rounded-full shrink-0"
                        style={{ backgroundColor: preset.accentHex }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-semibold text-[#F3F5F8] truncate">{preset.name}</div>
                        <div dir="ltr" className="font-mono-code text-[10.5px] truncate text-start text-[#636D80]">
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
                      className={`min-w-[54px] text-center font-mono-code text-[10.5px] font-semibold px-1.5 py-1 rounded-md hover:bg-[#232B3D] transition-colors cursor-pointer ${
                        testingIds[preset.id] ? 'text-[#38BDF8]' : latencyColor
                      }`}
                      title="Click to ping DNS server"
                    >
                      {testingIds[preset.id]
                        ? '...'
                        : preset.latencyMs !== null
                          ? `${preset.latencyMs} ms`
                          : '--'}
                    </button>

                    <button
                      type="button"
                      aria-label={`Favorite ${preset.name}`}
                      onClick={() =>
                        setPresets((prev) =>
                          prev.map((p) => (p.id === preset.id ? { ...p, isFavorite: !p.isFavorite } : p))
                        )
                      }
                      className="p-0.5 text-[#636D80] hover:text-amber-400 cursor-pointer"
                    >
                      <Star className={`w-3.5 h-3.5 ${preset.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>

                    <button
                      type="button"
                      aria-label={`Delete ${preset.name}`}
                      title="Delete DNS"
                      onClick={() => handleDeletePreset(preset)}
                      className="p-0.5 text-[#636D80] hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-[#202634] bg-[#151922] text-[11px] font-medium text-[#F3F5F8] hover:border-[#38BDF8] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{t.addProfile}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-[#202634] bg-[#151922] text-[11px] font-medium text-[#9AA4B5] hover:border-[#38BDF8] hover:text-[#F3F5F8] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.importJson}</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-[#202634] bg-[#151922] text-[11px] font-medium text-[#9AA4B5] hover:border-[#38BDF8] hover:text-[#F3F5F8] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.exportJson}</span>
              </button>
              <input ref={fileInputRef} type="file" accept=".json" onChange={handleImportJson} className="hidden" />
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hidden rounded-[11px] bg-[#151922] border border-[#202634] divide-y divide-[#1D2330]">
              {customProfiles.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-4 text-center">
                  <p className="text-xs text-[#636D80]">No custom profiles saved yet.</p>
                  <button
                    type="button"
                    onClick={openAddProfile}
                    className="mt-2.5 px-3 py-1.5 rounded-md bg-[#38BDF8]/15 text-[#38BDF8] text-xs font-semibold hover:bg-[#38BDF8]/25 cursor-pointer"
                  >
                    + Create Custom Profile
                  </button>
                </div>
              ) : (
                customProfiles.map((profile) => (
                  <div key={profile.id} className="flex items-center justify-between px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        selectPreset(profile.id);
                        setActiveNav('dns');
                      }}
                      className="text-start min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-[#F3F5F8] truncate">{profile.name}</div>
                      <div dir="ltr" className="font-mono-code text-[10.5px] text-[#38BDF8] text-start">
                        {profile.primaryIpv4}
                        {profile.secondaryIpv4 ? ` / ${profile.secondaryIpv4}` : ''}
                      </div>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${profile.name}`}
                        onClick={() => openEditProfile(profile)}
                        className="p-1.5 rounded hover:bg-[#1C222E] text-[#9AA4B5] hover:text-[#38BDF8] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${profile.name}`}
                        onClick={() => handleDeleteProfile(profile)}
                        className="p-1.5 rounded hover:bg-[#1C222E] text-[#9AA4B5] hover:text-rose-400 cursor-pointer"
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
          <div className="flex-1 overflow-y-auto scrollbar-hidden space-y-2">
            <div className="rounded-[11px] bg-[#151922] border border-[#202634] divide-y divide-[#1D2330] px-3">
              {[
                [t.startWin, startWithWindows, setStartWithWindows],
                [t.startMin, startMinimized, setStartMinimized],
                [t.autoApply, autoApplyLast, setAutoApplyLast],
                [t.autoUpdate, autoUpdate, setAutoUpdate],
              ].map(([label, val, setter]) => {
                const enabled = Boolean(val);
                return (
                  <button
                    key={String(label)}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => (setter as (v: boolean) => void)(!enabled)}
                    className="w-full flex items-center justify-between py-2 text-xs text-start cursor-pointer"
                  >
                    <span className="text-[#F3F5F8]">{String(label)}</span>
                    <span
                      dir="ltr"
                      className={`relative w-8 h-[18px] rounded-full transition-colors border shrink-0 ${
                        enabled
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8]/70'
                          : 'bg-[#1C222E] border-[#262E3F]'
                      }`}
                    >
                      <span
                        className={`absolute top-[2px] w-3 h-3 rounded-full transition-all ${
                          enabled ? 'left-[16px] bg-[#38BDF8]' : 'left-[2px] bg-[#636D80]'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleRestoreBackup}
                className="py-2 px-2 rounded-lg border border-[#202634] bg-[#151922] text-[11px] font-medium text-[#F3F5F8] hover:border-[#38BDF8] cursor-pointer"
              >
                {t.restoreBackup}
              </button>
              <button
                type="button"
                onClick={handleCheckUpdates}
                disabled={isCheckingUpdate}
                className="py-2 px-2 rounded-lg border border-[#202634] bg-[#151922] text-[11px] font-medium text-[#F3F5F8] hover:border-[#38BDF8] disabled:opacity-50 cursor-pointer"
              >
                {isCheckingUpdate ? 'Checking...' : t.checkUpdates}
              </button>
            </div>

            {updateBanner && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleDownloadUpdate}
                  disabled={downloadProgress !== null}
                  className="w-full py-2 px-2.5 rounded-lg border border-[#38BDF8] bg-[#151922] text-[11px] font-semibold text-[#F3F5F8] hover:bg-[#1C222E] disabled:opacity-60 cursor-pointer"
                >
                  {downloadProgress !== null
                    ? `Downloading ${updateBanner.assetName ?? 'update'}... ${downloadProgress}%`
                    : updateBanner.downloadUrl
                      ? `Download & Install v${updateBanner.version}`
                      : `Update v${updateBanner.version} available`}
                </button>
                {downloadProgress !== null && (
                  <div className="h-1 w-full rounded-full bg-[#151922] overflow-hidden">
                    <div
                      className="h-full bg-[#38BDF8] transition-all duration-200"
                      style={{ width: `${downloadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 6. Sleek Inset Activity Dock */}
      <div className="h-[112px] rounded-[10px] bg-[#0A0C10] border border-[#1E2432] px-3 py-2 flex flex-col shrink-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-semibold text-[#636D80]">{t.activityTitle}</span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClearLogs}
              aria-label="Clear activity logs"
              className="flex items-center gap-1 text-[10px] font-semibold text-[#9AA4B5] hover:text-rose-400 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>{t.clearLogs}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyLogs}
              className="flex items-center gap-1 text-[10px] font-semibold text-[#38BDF8] hover:text-sky-300 cursor-pointer"
            >
              {copiedLogs ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{t.copyLogs}</span>
            </button>
          </div>
        </div>
        <div
          ref={terminalScrollRef}
          dir="ltr"
          data-testid="terminal-log-panel"
          className="flex-1 overflow-y-auto scrollbar-hidden font-mono-code text-[9.5px] leading-[15px]"
        >
          {logs.map((entry) => {
            const color =
              entry.level === 'success'
                ? 'text-emerald-400'
                : entry.level === 'warning'
                  ? 'text-amber-400'
                  : entry.level === 'error'
                    ? 'text-rose-400'
                    : 'text-[#9AA4B5]';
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
        <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-20">
          <div className="w-full rounded-xl bg-[#0E1015] border border-[#202634] p-4 space-y-2.5 shadow-2xl">
            <div className="font-display font-semibold text-sm text-[#F3F5F8]">
              {editingId ? 'Edit Custom Profile' : 'New Custom DNS Profile'}
            </div>
            <div>
              <label className="block text-[11px] mb-0.5 text-[#9AA4B5]">Profile Name *</label>
              <input
                type="text"
                aria-label="Profile Name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., Office Resolver"
                className="w-full px-2.5 py-1.5 rounded-md border border-[#202634] bg-[#151922] text-xs text-[#F3F5F8] outline-none focus:border-[#38BDF8]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] mb-0.5 text-[#9AA4B5]">Primary IPv4 *</label>
                <input
                  type="text"
                  aria-label="Primary IPv4"
                  value={formPrimary4}
                  onChange={(e) => setFormPrimary4(e.target.value)}
                  placeholder="1.1.1.1"
                  className="w-full px-2.5 py-1.5 rounded-md border border-[#202634] bg-[#151922] text-xs text-[#F3F5F8] font-mono-code outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label className="block text-[11px] mb-0.5 text-[#9AA4B5]">Secondary IPv4</label>
                <input
                  type="text"
                  aria-label="Secondary IPv4"
                  value={formSecondary4}
                  onChange={(e) => setFormSecondary4(e.target.value)}
                  placeholder="1.0.0.1"
                  className="w-full px-2.5 py-1.5 rounded-md border border-[#202634] bg-[#151922] text-xs text-[#F3F5F8] font-mono-code outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] mb-0.5 text-[#9AA4B5]">Primary IPv6</label>
                <input
                  type="text"
                  aria-label="Primary IPv6"
                  value={formPrimary6}
                  onChange={(e) => setFormPrimary6(e.target.value)}
                  placeholder="2606:4700::1111"
                  className="w-full px-2.5 py-1.5 rounded-md border border-[#202634] bg-[#151922] text-xs text-[#F3F5F8] font-mono-code outline-none focus:border-[#38BDF8]"
                />
              </div>
              <div>
                <label className="block text-[11px] mb-0.5 text-[#9AA4B5]">Secondary IPv6</label>
                <input
                  type="text"
                  aria-label="Secondary IPv6"
                  value={formSecondary6}
                  onChange={(e) => setFormSecondary6(e.target.value)}
                  placeholder="2606:4700::1001"
                  className="w-full px-2.5 py-1.5 rounded-md border border-[#202634] bg-[#151922] text-xs text-[#F3F5F8] font-mono-code outline-none focus:border-[#38BDF8]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] mb-0.5 text-[#9AA4B5]">DoH HTTPS URL (Optional)</label>
              <input
                type="text"
                aria-label="DoH HTTPS URL"
                value={formDoh}
                onChange={(e) => setFormDoh(e.target.value)}
                placeholder="https://dns.google/dns-query"
                className="w-full px-2.5 py-1.5 rounded-md border border-[#202634] bg-[#151922] text-xs text-[#F3F5F8] font-mono-code outline-none focus:border-[#38BDF8]"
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
                className="py-1.5 rounded-md border border-[#202634] bg-[#151922] text-xs text-[#9AA4B5] hover:text-[#F3F5F8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                className="py-1.5 rounded-md bg-[#38BDF8] text-[#090B0F] font-semibold text-xs hover:bg-sky-300 cursor-pointer"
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
