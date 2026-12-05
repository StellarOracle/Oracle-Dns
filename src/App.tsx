import { useState } from 'react';
import { Check, Download } from 'lucide-react';
import { OracleDesktopWindow } from './components/OracleDesktopWindow';
import { SourceExplorer } from './components/SourceExplorer';
import { BuildGuide } from './components/BuildGuide';
import { OracleLogo } from './components/OracleLogo';
import { BUILT_IN_PRESETS } from './utils/dnsLogic';
import { buildZipBytes } from './utils/zipBuilder';
import { REPO_FILES } from './data/repoFiles';

type ViewMode = 'preview' | 'source' | 'build';

export default function App() {
  const [view, setView] = useState<ViewMode>('preview');
  const [downloadedZip, setDownloadedZip] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('cloudflare');

  const handleDownloadZip = () => {
    const zipBytes = buildZipBytes(
      REPO_FILES.map((file) => ({
        path: file.path,
        content: file.content,
      }))
    );
    const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'OracleDns-Project.zip';
    a.click();
    URL.revokeObjectURL(url);
    setDownloadedZip(true);
    window.setTimeout(() => setDownloadedZip(false), 1800);
  };

  return (
    <div
      style={{
        backgroundImage:
          'radial-gradient(ellipse 65% 45% at 24% 28%, rgba(56, 189, 248, 0.06), transparent 72%)',
      }}
      className="min-h-screen bg-[#090B0F] text-[#F3F5F8] flex flex-col"
    >
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-[#202634] bg-[#0E1015]/90 backdrop-blur-sm">
        <div className="max-w-[1280px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setView('preview');
            }}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#F3F5F8] whitespace-nowrap shrink-0"
          >
            <OracleLogo size={24} />
            <span>Oracle</span>
          </a>

          <nav className="flex items-center gap-6 text-sm font-medium">
            {(
              [
                ['preview', 'Desktop Preview'],
                ['source', 'Source Explorer'],
                ['build', 'Build & Release'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  view === id
                    ? 'border-[#38BDF8] text-[#F3F5F8]'
                    : 'border-transparent text-[#9AA4B5] hover:text-[#F3F5F8]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleDownloadZip}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#38BDF8] text-[#090B0F] text-xs font-semibold hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {downloadedZip ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            <span>{downloadedZip ? 'ZIP Downloaded' : 'Download Project ZIP'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8">
        {view === 'preview' && (
          <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-10 items-start">
            {/* Left: Interactive 420x640 WPF Window Prototype */}
            <div className="flex justify-center lg:justify-start">
              <OracleDesktopWindow
                selectedPresetId={selectedPresetId}
                onSelectPreset={setSelectedPresetId}
              />
            </div>

            {/* Right: Architecture & Clickable Server Catalog */}
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#F3F5F8] text-balance">
                  Oracle DNS Changer for Windows 10 &amp; 11
                </h1>
                <p className="text-sm text-[#9AA4B5] mt-2 leading-relaxed max-w-2xl">
                  Built with C# 12, .NET 8, and WPF using CommunityToolkit.Mvvm. Crafted around a single
                  Obsidian Graphite dark theme with Windows 11 DoH encryption, concurrent latency
                  benchmarking, and custom JSON profiles.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#202634]">
                <div>
                  <div className="text-xs text-[#636D80]">Runtime</div>
                  <div className="font-mono-code text-sm font-semibold text-[#F3F5F8] mt-0.5">.NET 8 WPF</div>
                </div>
                <div>
                  <div className="text-xs text-[#636D80]">Built-in Servers</div>
                  <div className="font-mono-code text-sm font-semibold text-[#38BDF8] mt-0.5">
                    {BUILT_IN_PRESETS.length} Presets
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#636D80]">Repository Files</div>
                  <div className="font-mono-code text-sm font-semibold text-[#F3F5F8] mt-0.5">
                    {REPO_FILES.length} Files
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#636D80]">Privilege Level</div>
                  <div className="font-mono-code text-sm font-semibold text-[#F3F5F8] mt-0.5">Administrator</div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-base font-semibold text-[#F3F5F8]">
                    Included DNS Server Catalog
                  </h2>
                  <button
                    type="button"
                    onClick={() => setView('source')}
                    className="text-xs font-medium text-[#38BDF8] hover:text-sky-300 cursor-pointer"
                  >
                    Inspect C# Source Files →
                  </button>
                </div>

                <div className="rounded-xl border border-[#202634] bg-[#0E1015] overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#202634] text-[#636D80]">
                        <th className="py-2.5 px-3.5 font-medium">Provider</th>
                        <th className="py-2.5 px-3 font-medium">Category</th>
                        <th className="py-2.5 px-3 font-medium">Primary IPv4</th>
                        <th className="py-2.5 px-3 font-medium">Secondary IPv4</th>
                        <th className="py-2.5 px-3.5 font-medium">DoH (Win 11)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#181D28]">
                      {BUILT_IN_PRESETS.map((preset) => {
                        const active = preset.id === selectedPresetId;
                        return (
                          <tr
                            key={preset.id}
                            onClick={() => setSelectedPresetId(preset.id)}
                            className={`transition-colors cursor-pointer ${
                              active ? 'bg-[#151922]' : 'hover:bg-[#12161F]'
                            }`}
                          >
                            <td className="py-2 px-3.5 font-medium text-[#F3F5F8]">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="w-1.5 h-3.5 rounded-full shrink-0"
                                  style={{ backgroundColor: preset.accentHex }}
                                />
                                <span>{preset.name}</span>
                              </div>
                            </td>
                            <td className="py-2 px-3 text-[#9AA4B5]">
                              {preset.category === 'IranFriendly' ? 'Iran-Friendly' : 'Global'}
                            </td>
                            <td className="py-2 px-3 font-mono-code text-[#38BDF8]">{preset.primaryIpv4}</td>
                            <td className="py-2 px-3 font-mono-code text-[#9AA4B5]">{preset.secondaryIpv4}</td>
                            <td className="py-2 px-3.5 text-[#9AA4B5]">
                              {preset.dohTemplate ? 'Supported' : 'UDP/53'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {view === 'source' && <SourceExplorer />}
        {view === 'build' && <BuildGuide />}
      </main>
    </div>
  );
}
