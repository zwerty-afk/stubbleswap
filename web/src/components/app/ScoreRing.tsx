export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const v = Math.max(0, Math.min(100, Math.round(score)));
  const stroke = v >= 75 ? "var(--ok-foreground)" : v >= 45 ? "var(--warn-foreground)" : "var(--fire-foreground)";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Match score ${v} out of 100`}>
      <svg viewBox="0 0 36 36" className="size-full -rotate-90"><circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--muted)" strokeWidth="3.5" />
        <circle key={v} cx="18" cy="18" r="15.9" fill="none" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${v} 100`} className="score-arc" /></svg>
      <span className="absolute inset-0 grid place-items-center font-bold" style={{ fontSize: size / 3.6 }}>{v}</span>
    </div>
  );
}
