import { Link } from "@tanstack/react-router";
export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <Link to="/" className={`flex items-center gap-2 text-lg font-bold tracking-tight ${compact ? "max-sm:gap-1.5 max-sm:text-base" : ""} ${light ? "text-ink-foreground" : "text-foreground"}`}>
      <svg viewBox="0 0 32 32" className={compact ? "size-8 max-sm:size-7" : "size-8"} aria-hidden>
        <rect width="32" height="32" rx="9" fill="var(--brand)" />
        <path d="M16 25V11M16 15c-2.5-.5-4-2.5-4-5M16 15c2.5-.5 4-2.5 4-5M16 20c-3-.5-5.5-3-5.5-6M16 20c3-.5 5.5-3 5.5-6" stroke="var(--brand-foreground)" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
      <span className={compact ? "max-[365px]:sr-only" : undefined}>StubbleSwap</span>
    </Link>
  );
}
