import { MARK_FROM, MARK_PATH, MARK_TO } from "@/brand";

// The Aurynix logo as the aurynix.dev header draws it (from the brand kit's examples/nextjs/Logo.tsx),
// followed by the product name, per the "Aurynix <Product>" naming rule.

export function AurynixMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true">
      <defs>
        <linearGradient id="aurynix-mark" x1="0" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor={MARK_FROM} />
          <stop offset="1" stopColor={MARK_TO} />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#aurynix-mark)" />
      <path fill="#fff" fillRule="evenodd" d={MARK_PATH} />
    </svg>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5" style={{ fontSize: size * 0.59 }}>
      <AurynixMark size={size} />
      <span className="font-extrabold tracking-brand text-ink">Aurynix</span>
      <span className="font-semibold tracking-brand text-accent-text">Tempo</span>
    </span>
  );
}
