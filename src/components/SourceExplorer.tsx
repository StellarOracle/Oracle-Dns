import { useMemo, useState } from 'react';
import { Check, Copy, FileCode2, FolderTree, Search } from 'lucide-react';
import { REPO_FILES, RepoFileEntry } from '../data/repoFiles';

const GROUP_ORDER: RepoFileEntry['group'][] = [
  'Solution & Config',
  'Views & App',
  'ViewModels',
  'Models',
  'Services',
  'Resources & Assets',
  'Tests',
  'GitHub & Installer',
];

export function SourceExplorer() {
  const [selectedPath, setSelectedPath] = useState<string>('src/OracleDns/ViewModels/MainViewModel.cs');
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return REPO_FILES;
    return REPO_FILES.filter(
      (f) => f.path.toLowerCase().includes(q) || f.group.toLowerCase().includes(q)
    );
  }, [search]);

  const activeFile = REPO_FILES.find((f) => f.path === selectedPath) ?? filteredFiles[0] ?? REPO_FILES[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
    } catch {
      // Clipboard fallback ignored in restricted contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-4 h-[680px]">
      {/* File Tree Sidebar */}
      <aside className="rounded-xl border border-[#202634] bg-[#0E1015] flex flex-col overflow-hidden">
        <div className="p-3 border-b border-[#202634] space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-[#F3F5F8]">
            <span className="flex items-center gap-1.5">
              <FolderTree className="w-4 h-4 text-[#38BDF8]" />
              OracleDns Repository
            </span>
            <span className="font-mono-code text-[#636D80]">{REPO_FILES.length} files</span>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#636D80] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter files..."
              aria-label="Filter repository files"
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#151922] border border-[#202634] text-xs text-[#F3F5F8] outline-none focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {GROUP_ORDER.map((group) => {
            const items = filteredFiles.filter((f) => f.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group}>
                <div className="px-2 pb-1 text-[11px] font-semibold text-[#636D80]">
                  {group}
                </div>
                <div className="space-y-0.5">
                  {items.map((file) => {
                    const active = file.path === activeFile?.path;
                    const shortName = file.path.split('/').pop() ?? file.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => setSelectedPath(file.path)}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#38BDF8]/15 text-[#38BDF8] font-medium'
                            : 'text-[#9AA4B5] hover:bg-[#151922] hover:text-[#F3F5F8]'
                        }`}
                      >
                        <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate font-mono-code text-[11.5px]">{shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Code Viewer */}
      <section className="rounded-xl border border-[#202634] bg-[#0E1015] flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#202634] bg-[#151922] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="font-mono-code text-xs text-[#F3F5F8] truncate">{activeFile?.path}</div>
            <div className="text-[11px] text-[#636D80]">
              {activeFile?.group} · {activeFile?.content.split('\n').length ?? 0} lines
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#202634] bg-[#0E1015] text-xs font-medium text-[#F3F5F8] hover:border-[#38BDF8] shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy File'}</span>
          </button>
        </div>

        <pre className="flex-1 overflow-auto p-4 font-mono-code text-xs leading-relaxed text-slate-300">
          <code>{activeFile?.content}</code>
        </pre>
      </section>
    </div>
  );
}
