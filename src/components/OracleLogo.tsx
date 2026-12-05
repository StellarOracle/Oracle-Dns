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
      <rect
        x="14"
        y="14"
        width="228"
        height="228"
        rx="54"
        fill="#0B0D10"
        stroke="#1E293B"
        strokeWidth="8"
      />
      <circle
        cx="128"
        cy="128"
        r="82"
        stroke="#22D3EE"
        strokeOpacity="0.22"
        strokeWidth="3"
        strokeDasharray="6 8"
      />
      <path
        d="M38 128C60 88 92 70 128 70C164 70 196 88 218 128C196 168 164 186 128 186C92 186 60 168 38 128Z"
        stroke="#22D3EE"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="128" cy="128" r="34" stroke="#22D3EE" strokeWidth="8" fill="#0B0D10" />
      <circle cx="128" cy="128" r="14" fill="#22D3EE" />
    </svg>
  );
}
