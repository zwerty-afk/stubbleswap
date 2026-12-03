import { useTranslate } from "@/lib/stubbleswap/locale";
import { useEffect, useState } from "react";
import { Camera, Loader2, RefreshCw } from "lucide-react";
import type { PhotoGrade as Grade } from "@/lib/stubbleswap/voice-forms";

const tone = { good: "bg-ok text-ok-foreground", fair: "bg-warn text-warn-foreground", poor: "bg-fire text-fire-foreground" } as const;

export function PhotoGrade() {
  const t = useTranslate();
  const [preview, setPreview] = useState<string | null>(null);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function pick(file: File | undefined) {
    if (!file || busy) return;
    if (file.size > 3_000_000) { setError("Choose a photo smaller than 3 MB."); return; }
    setError(""); setGrade(null); setPreview(URL.createObjectURL(file)); setBusy(true);
    const fd = new FormData(); fd.append("image", file);
    try {
      const res = await fetch("/api/residue-photo", { method: "POST", body: fd });
      const data = (await res.json()) as Grade & { error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? "Photo check failed.");
      setGrade(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Photo check failed."); }
    setBusy(false);
  }

  return (
    <section className="rounded-2xl border bg-card p-5">
      <h2 className="text-xl">{t("Check quality from a photo")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Upload a clear photo of your bales or straw. See visible quality cues before listing.</p>
      <label className={`photo-drop relative mt-4 grid aspect-[4/3] cursor-pointer place-items-center overflow-hidden rounded-xl border-2 border-dashed ${preview ? "border-transparent" : ""}`}>
        <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={(e) => void pick(e.target.files?.[0])} />
        {preview ? <img src={preview} alt="Your residue" className="absolute inset-0 size-full object-cover" /> :
          <span className="flex flex-col items-center gap-2 text-sm text-muted-foreground"><span className="grid size-12 place-items-center rounded-full bg-accent text-accent-foreground"><Camera className="size-5" /></span>{t("Take or upload a photo")}</span>}
        {busy && <span className="absolute inset-0 grid place-items-center bg-background/60 backdrop-blur-sm"><span className="scan-line absolute inset-x-0 top-0 h-0.5 bg-primary" /><Loader2 className="size-7 animate-spin text-primary" /></span>}
        {preview && !busy && <span className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-xs font-medium shadow"><RefreshCw className="size-3" /> Change photo</span>}
      </label>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      {grade && (
        <div className="rise mt-4 space-y-3">
          <div className="flex items-center gap-4">
            <div className="relative size-16 shrink-0">
              <svg viewBox="0 0 36 36" className="size-16 -rotate-90"><circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--muted)" strokeWidth="3.5" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${Math.max(0, Math.min(100, grade.score))} 100`} className="score-arc" /></svg>
              <span className="absolute inset-0 grid place-items-center text-lg font-bold">{Math.round(grade.score)}</span>
            </div>
            <div><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${tone[grade.grade]}`}>{grade.grade} quality</span>
              <p className="mt-1 text-sm text-muted-foreground">Visual appearance: {grade.dryness}{grade.crop ? ` · ${grade.crop}` : ""}</p></div>
          </div>
          <ul className="space-y-1 text-sm">{grade.observations.map((o) => <li key={o}>• {o}</li>)}{grade.contamination.map((c) => <li key={c} className="text-fire-foreground">• {c}</li>)}</ul>
          <p className="rounded-lg bg-accent p-3 text-sm text-accent-foreground">{grade.advice}</p>
          <p className="text-xs text-muted-foreground">Use a moisture meter to measure moisture before listing.</p>
        </div>)}
    </section>
  );
}
