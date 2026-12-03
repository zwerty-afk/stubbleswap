import { useTranslate } from "@/lib/stubbleswap/locale";
import { useEffect, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { request } from "@/lib/stubbleswap/api";
import { Field } from "./Field";
import { Button } from "@/components/ui/button";

export type Place = { label: string; lat: number; lon: number };
type SearchResult = Place & { id: string };

export function PlaceField({ value, onChange }: { value: Place | null; onChange: (value: Place | null) => void }) {
  const t = useTranslate();
  const [query, setQuery] = useState(value?.label ?? "");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (value?.label) setQuery(value.label); }, [value?.label]);
  const search = async () => {
    setBusy(true);
    setMessage("");
    try {
      const matches = await request<SearchResult[]>("/api/live/places?q=" + encodeURIComponent(query));
      setResults(matches);
      if (!matches.length) setMessage("No match. Try the district, or use your location.");
    } catch { setMessage("Place search is unavailable. Try using your location."); }
    finally { setBusy(false); }
  };
  const locate = () => {
    if (!navigator.geolocation) return setMessage("Location is unavailable on this device.");
    setMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (coords.latitude < 6 || coords.latitude > 38 || coords.longitude < 67 || coords.longitude > 98) return setMessage("Choose a location within India.");
      const label = query.trim() || "Current location";
      setQuery(label);
      onChange({ label, lat: coords.latitude, lon: coords.longitude });
      setResults([]);
      setMessage("");
    }, () => setMessage("Location access is unavailable. Search by village or district."), { timeout: 10000 });
  };
  return (
    <div className="space-y-2">
      <Field label="Village, district or city" icon={MapPin} value={query} onChange={(e) => {
        setQuery(e.target.value); setResults([]); onChange(null);
      }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (!busy && query.trim().length >= 2) void search(); } }} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" disabled={busy || query.trim().length < 2} onClick={() => void search()}>{busy ? "Searching…" : t("Find place")}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={locate}><LocateFixed /> Use my location</Button>
      </div>
      {results.length > 0 && <ul className="divide-y rounded-xl border bg-card text-sm">{results.map((result) => (
        <li key={result.id}><button type="button" className="w-full px-3 py-2 text-left hover:bg-accent" onClick={() => {
          onChange(result); setQuery(result.label); setResults([]); setMessage("");
        }}>{result.label}</button></li>
      ))}</ul>}
      {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
      {value && <p className="text-xs text-primary">{t("Location confirmed")}</p>}
    </div>
  );
}
