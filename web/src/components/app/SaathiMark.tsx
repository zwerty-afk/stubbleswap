import { cn } from "@/lib/utils";
/** Saathi identity: a sheaf of three stalks inside a speech bubble. */
export function SaathiMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={cn("shrink-0", className)}>
      <path d="M8 6h32a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H20l-9 7v-7H8a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4z" fill="var(--ink)" />
      <g stroke="var(--ember)" strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M24 30V12" /><path d="M24 17c-3-1-5-4-5-7" /><path d="M24 17c3-1 5-4 5-7" />
        <path d="M24 23c-4-1-7-4-7-8" /><path d="M24 23c4-1 7-4 7-8" />
      </g>
    </svg>
  );
}
