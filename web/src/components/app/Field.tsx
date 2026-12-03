import { useTranslate } from "@/lib/stubbleswap/locale";
import type { ComponentType, InputHTMLAttributes, ReactNode } from "react";

/** Polished input: icon well, label, hint, AI-filled highlight. */
export function Field({ label, icon: Icon, hint, suffix, filled, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; icon?: ComponentType<{ className?: string }>; hint?: ReactNode; suffix?: string; filled?: boolean }) {
  const t = useTranslate();
  return (
    <label className="group block">
      <span className="mb-1.5 flex items-center justify-between text-sm font-medium">{t(label)}{filled && <span className="fill-tag rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">{t("Filled by voice")}</span>}</span>
      <span className={`field-shell flex h-12 items-center gap-3 rounded-xl border bg-card px-3.5 ${filled ? "field-filled" : ""}`}>
        {Icon && <Icon className="size-[18px] shrink-0 text-muted-foreground transition group-focus-within:text-primary" />}
        <input {...props} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-hidden placeholder:text-muted-foreground/70" />
        {suffix && <span className="shrink-0 text-sm text-muted-foreground">{suffix}</span>}
      </span>
      {hint && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function SelectField({ label, icon: Icon, children, filled, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; icon?: ComponentType<{ className?: string }>; filled?: boolean }) {
  const t = useTranslate();
  return (
    <label className="group block">
      <span className="mb-1.5 flex items-center justify-between text-sm font-medium">{t(label)}{filled && <span className="fill-tag rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">{t("Filled by voice")}</span>}</span>
      <span className={`field-shell flex h-12 items-center gap-3 rounded-xl border bg-card px-3.5 ${filled ? "field-filled" : ""}`}>
        {Icon && <Icon className="size-[18px] shrink-0 text-muted-foreground transition group-focus-within:text-primary" />}
        <select {...props} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-hidden">{children}</select>
      </span>
    </label>
  );
}
