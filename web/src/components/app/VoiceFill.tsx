import { useLocale, useTranslate } from "@/lib/stubbleswap/locale";
import { useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import type { VoiceForm } from "@/lib/stubbleswap/voice-forms";
import { sendRecording, useVoiceRecording } from "@/lib/stubbleswap/recording";

export function VoiceFill({ form, example, onFields }: { form: VoiceForm; example?: string; onFields: (fields: Record<string, unknown>) => void }) {
  const locale = useLocale();
  const t = useTranslate();
  const signup = form === "signup";
  const [heard, setHeard] = useState("");
  const [filled, setFilled] = useState(false);
  const { state, error, toggle } = useVoiceRecording(async (file, signal) => {
    const data = await sendRecording(file, locale, form, signal);
    setHeard(data.transcript ?? "");
    if (data.fields && Object.keys(data.fields).length) {
      onFields(data.fields);
      setFilled(true);
    }
  });
  const label = state === "recording" ? "Listening · pause to finish" : state === "working" || state === "requesting" ? "Filling details" : signup ? "Fill sign-up by voice" : "Or fill by voice";
  return (
    <div className={signup ? "flex flex-col items-start gap-2 rounded-xl border bg-muted/40 p-3.5" : "flex flex-col items-center gap-2 border-t pt-5"}>
      <button type="button" onClick={() => { if (state === "idle") setFilled(false); void toggle(); }} disabled={state === "working" || state === "requesting"}
        className={`inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition active:scale-95 ${state === "recording" ? "border-destructive/40 bg-destructive/10 text-destructive" : "bg-card hover:border-primary/40 hover:bg-accent"}`}>
        {state === "working" || state === "requesting" ? <Loader2 className="size-4 animate-spin" /> : state === "recording" ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4 text-primary" />}
        {t(label)}
        {state === "recording" && <span className="ml-1 flex h-4 items-end gap-0.5">{Array.from({ length: 5 }, (_, i) => <span key={i} className="eq-bar w-0.5 rounded-full bg-current" style={{ animationDelay: `${i * 0.12}s` }} />)}</span>}
      </button>
      {state === "idle" && !error && (heard || example || filled) && <p role="status" className="max-w-full break-words text-xs text-muted-foreground">
        {signup && filled ? t("Review the filled details before signing up.") : heard ? `“${heard}”` : example}
      </p>}
      {error && <p role="status" className="text-center text-xs text-destructive">{error}</p>}
    </div>
  );
}
