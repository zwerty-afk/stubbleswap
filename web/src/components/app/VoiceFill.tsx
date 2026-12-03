import { useLocale, useTranslate } from "@/lib/stubbleswap/locale";
import { useRef, useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import type { VoiceForm } from "@/lib/stubbleswap/voice-forms";

/** Record a voice note, send it for transcription + field extraction, hand fields back. */
export function VoiceFill({ form, example, onFields }: { form: VoiceForm; example?: string; onFields: (f: Record<string, unknown>) => void }) {
  const locale = useLocale();
  const t = useTranslate();
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [heard, setHeard] = useState(""); const [error, setError] = useState("");
  const rec = useRef<MediaRecorder | null>(null); const chunks = useRef<Blob[]>([]);

  async function start() {
    setError(""); setHeard("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); chunks.current = [];
      mr.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState("working");
        const fd = new FormData(); fd.append("action", form); fd.append("language", locale); fd.append("audio", new Blob(chunks.current, { type: mr.mimeType || "audio/webm" }), "voice.webm");
        try {
          const res = await fetch("/api/voice-fill", { method: "POST", body: fd });
          const data = (await res.json()) as { transcript?: string; fields?: Record<string, unknown>; error?: string };
          if (!res.ok || !data.fields) throw new Error(data.error ?? "Voice fill failed.");
          setHeard(data.transcript ?? ""); onFields(data.fields);
        } catch (e) { setError(e instanceof Error ? e.message : "Voice fill failed."); }
        setState("idle");
      };
      rec.current = mr; mr.start();
      window.setTimeout(() => { if (mr.state === "recording") mr.stop(); }, 25000); setState("recording");
    } catch { setError("Microphone blocked. Please type instead."); }
  }

  const label = state === "recording" ? "Listening — tap to stop" : state === "working" ? "Filling details" : "Or fill by voice";
  return (
    <div className="flex flex-col items-center gap-2 border-t pt-5">
      <button type="button" onClick={state === "recording" ? () => rec.current?.stop() : start} disabled={state === "working"}
        className={`inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition active:scale-95 ${state === "recording" ? "border-destructive/40 bg-destructive/10 text-destructive" : "bg-card hover:border-primary/40 hover:bg-accent"}`}>
        {state === "working" ? <Loader2 className="size-4 animate-spin" /> : state === "recording" ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4 text-primary" />}
        {t(label)}
        {state === "recording" && <span className="ml-1 flex h-4 items-end gap-0.5">{Array.from({ length: 5 }, (_, i) => <span key={i} className="eq-bar w-0.5 rounded-full bg-current" style={{ animationDelay: `${i * 0.12}s` }} />)}</span>}
      </button>
      {!heard && !error && example && <p className="text-center text-xs text-muted-foreground">{example}</p>}
      {heard && !error && <p className="max-w-full truncate text-xs text-muted-foreground">“{heard}”</p>}
      {error && <p className="text-center text-xs text-destructive">{error}</p>}
    </div>
  );
}
