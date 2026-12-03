import Link from "next/link";

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <defs>
        <linearGradient id="sv-g1" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF6B4A" />
          <stop offset="1" stopColor="#7C5CFF" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="url(#sv-g1)" />
      <rect x="7" y="19" width="5" height="6" rx="1.6" fill="#0F1226" opacity=".9" />
      <rect x="13.5" y="14" width="5" height="11" rx="1.6" fill="#0F1226" opacity=".9" />
      <rect x="20" y="8" width="5" height="17" rx="1.6" fill="#0F1226" opacity=".9" />
      <circle cx="22.5" cy="8" r="2.4" fill="#22D3EE" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="StepViz home">
      <LogoMark />
      <span className="font-display text-[1.15rem] font-bold tracking-tight">
        Step<span className="text-coral">Viz</span>
      </span>
    </Link>
  );
}
