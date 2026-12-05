import { useState } from 'react';
import { Check, Download } from 'lucide-react';
import { OracleDesktopWindow } from './components/OracleDesktopWindow';
import { SourceExplorer } from './components/SourceExplorer';
import { BuildGuide } from './components/BuildGuide';
import { BUILT_IN_PRESETS } from './utils/dnsLogic';
import { buildZipBytes } from './utils/zipBuilder';
import { REPO_FILES } from './data/repoFiles';

type ViewMode = 'preview' | 'source' | 'build';

export default function App() {
  const [view, setView] = useState<ViewMode>('preview');
  const [downloadedZip, setDownloadedZip] = useState(false);

  const handleDownloadZip = () => {
    const zipBytes = buildZipBytes(
      REPO_FILES.map((file) => ({
        path: `OracleDns/${file.path}`,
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
    <div className="min-h-screen bg-[#07090C] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-[#1E2532] bg-[#0B0D10]">
        <div className="max-w-[1280px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setView('preview');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            Oracle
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
                    ? 'border-cyan-400 text-slate-100'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleDownloadZip}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-400 text-[#0B0D10] text-xs font-semibold hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {downloadedZip ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            <span>{downloadedZip ? 'ZIP Downloaded' : 'Download Project ZIP'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8">
        {view === 'preview' && (
          <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-8 items-start">
            {/* Left: Interactive 420x640 WPF Window Prototype */}
            <div className="flex justify-center lg:justify-start">
              <OracleDesktopWindow />
            </div>

            {/* Right: Architecture & Feature Reference */}
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-100 text-balance">
                  Oracle DNS Changer for Windows 10 &amp; 11
                </h1>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed max-w-2xl">
                  Built with C# 12, .NET 8, and WPF using CommunityToolkit.Mvvm. The interactive window on the left
                  reproduces the 420×640 borderless interface, theme switch, Persian RTL localization, latency
                  benchmarking, custom profile validation, and terminal logging.
                </p>
              </div>

              {/* Clean unboxed spec summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#1E2532]">
                <div>
                  <div className="text-xs text-slate-500">Runtime</div>
                  <div className="font-mono-code text-sm font-semibold text-slate-100 mt-0.5">.NET 8 WPF</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Built-in Servers</div>
                  <div className="font-mono-code text-sm font-semibold text-cyan-400 mt-0.5">
                    {BUILT_IN_PRESETS.length} Presets
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Repository Files</div>
                  <div className="font-mono-code text-sm font-semibold text-slate-100 mt-0.5">
                    {REPO_FILES.length} Files
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Privilege Level</div>
                  <div className="font-mono-code text-sm font-semibold text-slate-100 mt-0.5">Administrator</div>
                </div>
              </div>

              {/* Built-in DNS Catalog Table */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-base font-semibold text-slate-100">
                    Included DNS Server Catalog
                  </h2>
                  <button
                    type="button"
                    onClick={() => setView('source')}
                    className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
                  >
                    Inspect C# Source Files →
                  </button>
                </div>

                <div className="rounded-xl border border-[#1E2532] bg-[#0B0D10] overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#1E2532] text-slate-500">
                        <th className="py-2.5 px-3 font-medium">Provider</th>
                        <th className="py-2.5 px-3 font-medium">Category</th>
                        <th className="py-2.5 px-3 font-medium">Primary IPv4</th>
                        <th className="py-2.5 px-3 font-medium">Secondary IPv4</th>
                        <th className="py-2.5 px-3 font-medium">DoH (Win 11)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#171C26]">
                      {BUILT_IN_PRESETS.map((preset) => (
                        <tr key={preset.id} className="hover:bg-[#12161D]/70">
                          <td className="py-2 px-3 font-medium text-slate-200">{preset.name}</td>
                          <td className="py-2 px-3 text-slate-400">
                            {preset.category === 'IranFriendly' ? 'Iran-Friendly' : 'Global'}
                          </td>
                          <td className="py-2 px-3 font-mono-code text-cyan-300">{preset.primaryIpv4}</td>
                          <td className="py-2 px-3 font-mono-code text-slate-400">{preset.secondaryIpv4}</td>
                          <td className="py-2 px-3 text-slate-400">
                            {preset.dohTemplate ? 'Supported' : 'UDP/53'}
                          </td>
                        </tr>
                      ))}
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
