import { Globe2 } from "lucide-react";
import { changeLanguage, useLocale } from "@/lib/stubbleswap/locale";
import type { Locale } from "@/lib/stubbleswap/i18n";

export function Language() {
  const value = useLocale();
  return (
    <label className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-2 text-sm">
      <Globe2 aria-hidden className="size-4 shrink-0" />
      <select aria-label="Language" className="h-full min-w-0 bg-transparent" value={value} onChange={(e) => changeLanguage(e.target.value as Locale)}>
        <option value="en">English</option><option value="hi">हिन्दी</option><option value="pa">ਪੰਜਾਬੀ</option>
      </select>
    </label>
  );
}
