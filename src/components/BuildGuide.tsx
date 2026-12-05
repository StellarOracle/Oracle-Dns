import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';

const PUBLISH_CMD = `dotnet publish src/OracleDns/OracleDns.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:PublishTrimmed=true -p:TrimMode=partial -o publish/win-x64`;

const STEPS = [
  {
    title: '1. One-Click Build on Windows 10/11',
    body: 'Download the project ZIP, extract it, and run build-and-install.ps1 in PowerShell. It installs .NET 8 & Inno Setup if missing and generates both Oracle.exe and the Setup installer.',
    code: 'powershell -ExecutionPolicy Bypass -File .\\build-and-install.ps1',
  },
  {
    title: '2. Run xUnit Verification Tests',
    body: 'Validate IPv4/IPv6/DoH parsers, all 13 built-in presets, and JSON profile serialization.',
    code: 'dotnet test OracleDns.sln --configuration Release',
  },
  {
    title: '3. Publish Single-File Self-Contained Executable',
    body: 'Produces a compressed, trimmed win-x64 Oracle.exe with embedded native libraries and no runtime installation required.',
    code: PUBLISH_CMD,
  },
  {
    title: '4. Automated GitHub Releases (EXE + Setup Installer)',
    body: 'Push a semantic tag (e.g. v1.0.0) to trigger .github/workflows/release.yml and attach both Oracle.exe and OracleDns-Setup-1.0.0-win-x64.exe automatically.',
    code: 'git tag v1.0.0 && git push origin v1.0.0',
  },
];

export function BuildGuide() {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const copyText = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {STEPS.map((step, idx) => (
        <div
          key={step.title}
          className="rounded-xl border border-[#202634] bg-[#0E1015] p-5 flex flex-col justify-between gap-4"
        >
          <div>
            <h2 className="font-display font-semibold text-base text-[#F3F5F8]">{step.title}</h2>
            <p className="text-sm text-[#9AA4B5] mt-1.5 leading-relaxed">{step.body}</p>
          </div>
          <div className="rounded-lg border border-[#202634] bg-[#0A0C10] p-3 flex items-start justify-between gap-3">
            <code className="font-mono-code text-xs text-[#38BDF8] break-all">{step.code}</code>
            <button
              type="button"
              onClick={() => copyText(step.code, idx)}
              aria-label={`Copy command for ${step.title}`}
              className="p-1.5 rounded-md border border-[#202634] bg-[#151922] text-[#9AA4B5] hover:border-[#38BDF8] hover:text-[#F3F5F8] shrink-0 cursor-pointer"
            >
              {copiedIdx === idx ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      ))}

      <div className="md:col-span-2 rounded-xl border border-[#202634] bg-[#0E1015] p-5 flex items-start gap-3">
        <Terminal className="w-5 h-5 text-[#38BDF8] shrink-0 mt-0.5" />
        <div className="text-sm text-[#9AA4B5] leading-relaxed">
          <span className="font-semibold text-[#F3F5F8]">Elevation &amp; Windows 11 Support: </span>
          Oracle embeds <code className="font-mono-code text-[#38BDF8]">app.manifest</code> with{' '}
          <code className="font-mono-code text-[#38BDF8]">requireAdministrator</code> so WMI{' '}
          <code className="font-mono-code text-[#38BDF8]">SetDNSServerSearchOrder</code>,{' '}
          <code className="font-mono-code text-[#38BDF8]">netsh interface ipv6</code>, and Windows 11{' '}
          <code className="font-mono-code text-[#38BDF8]">netsh dns add encryption</code> execute reliably without silent failures.
        </div>
      </div>
    </div>
  );
}
