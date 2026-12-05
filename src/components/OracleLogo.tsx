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
        <linearGradient id="oracleShell" x1="20" y1="16" x2="236" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1A2232" />
          <stop offset="100%" stopColor="#0B0E14" />
        </linearGradient>
        <linearGradient id="oraclePrism" x1="48" y1="48" x2="208" y2="208" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <radialGradient id="oracleCoreGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="oracleDiamond" x1="104" y1="98" x2="152" y2="158" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>

      <rect x="14" y="14" width="228" height="228" rx="60" fill="url(#oracleShell)" stroke="#263044" strokeWidth="5" />
      <circle cx="128" cy="128" r="70" fill="url(#oracleCoreGlow)" />

      <path
        d="M64 82 A 76 76 0 0 1 192 82"
        stroke="url(#oraclePrism)"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        d="M192 174 A 76 76 0 0 1 64 174"
        stroke="url(#oraclePrism)"
        strokeWidth="12"
        strokeLinecap="round"
      />

      <circle cx="128" cy="128" r="44" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="4" />
      <path d="M128 96 L160 128 L128 160 L96 128 Z" fill="url(#oracleDiamond)" />
      <circle cx="128" cy="128" r="8" fill="#0B0E14" />
    </svg>
  );
}
