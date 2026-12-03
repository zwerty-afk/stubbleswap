import { ChevronDown, Globe2 } from "lucide-react";
import { changeLanguage, useLocale } from "@/lib/stubbleswap/locale";
import type { Locale } from "@/lib/stubbleswap/i18n";

export function Language() {
  const value = useLocale();
  return (
    <label className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-2 text-sm">
      <Globe2 aria-hidden className="size-4 shrink-0" />
      <span className="relative h-full">
        <select aria-label="Language" className="h-full appearance-none bg-transparent pr-5" value={value} onChange={(e) => changeLanguage(e.target.value as Locale)}>
          <option value="en">English</option><option value="hi">हिन्दी</option><option value="pa">ਪੰਜਾਬੀ</option>
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-0.5 size-3 -translate-y-1/2" />
      </span>
    </label>
  );
}
