interface OracleLogoProps {
  size?: number;
}

export function OracleLogo({ size = 24 }: OracleLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="oracleObsidianBg" x1="24" y1="16" x2="232" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#19202C" />
          <stop offset="100%" stopColor="#0E1015" />
        </linearGradient>
        <linearGradient id="oracleSkyArc" x1="44" y1="72" x2="212" y2="184" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <radialGradient id="oracleIrisCore" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="55%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </radialGradient>
      </defs>

      <rect x="16" y="16" width="224" height="224" rx="56" fill="url(#oracleObsidianBg)" stroke="#262E3F" strokeWidth="6" />
      <path
        d="M42 128C64 90 95 72 128 72C161 72 192 90 214 128C192 166 161 184 128 184C95 184 64 166 42 128Z"
        stroke="url(#oracleSkyArc)"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="128" cy="128" r="32" stroke="#38BDF8" strokeWidth="7" fill="#0E1015" />
      <circle cx="128" cy="128" r="14" fill="url(#oracleIrisCore)" />
    </svg>
  );
}
