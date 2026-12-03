import { useTranslate } from "@/lib/stubbleswap/locale";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Wheat, Scale, Droplets, Radar, IndianRupee, Check, X } from "lucide-react";
import { PageHead, Pill } from "@/components/app/AppShell";
import { Field, SelectField } from "@/components/app/Field";
import { VoiceFill } from "@/components/app/VoiceFill";
import { ScoreRing } from "@/components/app/ScoreRing";
import { crops, mutate, today, useStore } from "@/lib/stubbleswap/store";
import { PlaceField, type Place } from "@/components/app/PlaceField";
import { Button } from "@/components/ui/button";
import { cap, inr, matchLot, matchScore, type Crop } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/buyer/needs")({ head: () => meta("My needs", "Tell us the residue you need and see how well available lots fit."), component: Needs });

function Needs() {
  const t = useTranslate();
  const [f, setF] = useState({ name: "", crop: "rice" as Crop, minTonnes: "", maxMoisturePct: "", radiusKm: "", pricePerTonne: "", deadline: "" });
  const [place, setPlace] = useState<Place | null>(null);
  const [busy, setBusy] = useState(false);
  const [filled, setFilled] = useState<Set<string>>(new Set());
  const upd = (k: keyof typeof f, v: string) => { setF({ ...f, [k]: v }); setFilled((x) => { const n = new Set(x); n.delete(k); return n; }); };
  const onVoice = (v: Record<string, unknown>) => {
    const next = { ...f }; const got = new Set<string>();
    if (typeof v.crop === "string") { next.crop = v.crop.toLowerCase() as Crop; got.add("crop"); }
    for (const [target, input] of [["minTonnes", "tonnes"], ["maxMoisturePct", "max_moisture"], ["radiusKm", "radius_km"], ["pricePerTonne", "price"]] as const) {
      if (typeof v[input] === "number") { next[target] = String(v[input]); got.add(target); }
    }
    setF(next); setFilled(got);
  };
  const req = { id: "", buyerId: "", buyer: "", lat: place?.lat ?? 0, lng: place?.lon ?? 0, crop: f.crop, minTonnes: Number(f.minTonnes), maxMoisturePct: Number(f.maxMoisturePct), radiusKm: Number(f.radiusKm), pricePerTonne: Number(f.pricePerTonne) };
  const lots = useStore((s) => s.lots);
  const saved = useStore((s) => s.requirements);
  const save = async () => {
    if (!place) return;
    setBusy(true);
    const result = await mutate("requirements", { name: f.name, crop: cap(f.crop), tonnes: req.minTonnes, max_moisture: req.maxMoisturePct,
      radius_km: req.radiusKm, price: req.pricePerTonne, deadline: f.deadline, place: place.label, lat: place.lat, lon: place.lon }, "Requirement saved");
    if (result) setF({ ...f, name: "" });
    setBusy(false);
  };
  const ready = Boolean(place && req.minTonnes > 0 && req.radiusKm > 0 && f.maxMoisturePct.trim() && req.maxMoisturePct >= 0 && req.maxMoisturePct <= 100);
  const results = (ready ? lots : []).map((l) => ({ m: matchLot(l, req), score: matchScore(l, req) })).filter((r) => r.score > 0).sort((a, b) => b.score - a.score);
  const eligibleTonnes = results.filter((r) => r.m.eligible).reduce((a, r) => a + r.m.lot.tonnes, 0);
  const coverage = req.minTonnes ? Math.min(100, (eligibleTonnes / req.minTonnes) * 100) : 0;

  return (
    <>
      <PageHead eyebrow="My needs" title="What residue do you need?">Speak or type your requirement. Matching lots update instantly with a fit score.</PageHead>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-2xl border bg-card p-6">
          <h2 className="text-xl">{t("Your requirement")}</h2>
          <div className="mt-4"><VoiceFill form="requirements" example="We need 20 tonnes of paddy straw under 15% moisture, within 50 km, at 2,100 rupees a tonne" onFields={onVoice} /></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Requirement name" value={f.name} onChange={(e) => upd("name", e.target.value)} />
            <SelectField label="Crop residue" icon={Wheat} value={f.crop} filled={filled.has("crop")} onChange={(e) => upd("crop", e.target.value)}>{crops.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</SelectField>
            <Field label="Quantity needed" icon={Scale} suffix="tonnes" inputMode="decimal" value={f.minTonnes} filled={filled.has("minTonnes")} onChange={(e) => upd("minTonnes", e.target.value)} />
            <Field label="Highest moisture accepted" icon={Droplets} suffix="%" inputMode="decimal" value={f.maxMoisturePct} filled={filled.has("maxMoisturePct")} onChange={(e) => upd("maxMoisturePct", e.target.value)} />
            <Field label="Collect from within" icon={Radar} suffix="km" inputMode="decimal" value={f.radiusKm} filled={filled.has("radiusKm")} onChange={(e) => upd("radiusKm", e.target.value)} />
            <Field label="Your price" icon={IndianRupee} suffix="/ tonne" inputMode="decimal" value={f.pricePerTonne} filled={filled.has("pricePerTonne")} onChange={(e) => upd("pricePerTonne", e.target.value)} />
            <Field label="Collect by" type="date" min={today()} value={f.deadline} onChange={(e) => upd("deadline", e.target.value)} />
          </div>
          <div className="mt-4"><PlaceField value={place} onChange={setPlace} /></div>
          <Button className="mt-5" disabled={busy || !ready || f.name.trim().length < 2 || !(req.pricePerTonne > 0) || f.deadline < today()} onClick={() => void save()}>{t("Save requirement")}</Button>
        </section>
        <section className="rounded-2xl border bg-card p-6">
          <h2 className="text-xl">{t("Supply coverage")}</h2>
          <div className="mt-4 flex items-center gap-4"><ScoreRing score={coverage} size={88} />
            <div><p className="text-2xl font-bold">{eligibleTonnes} t</p><p className="text-sm text-muted-foreground">of {req.minTonnes} t available from lots that fully meet your needs</p></div></div>
          <p className="mt-4 rounded-lg bg-accent p-3 text-sm text-accent-foreground">{coverage >= 100 ? "You can fill this order now." : results.some((r) => r.m.eligible) ? "Pool several lots, or widen your distance or moisture limit to fill the rest." : "No lot fully fits yet — try a wider distance or higher moisture limit."}</p>
        </section>
      </div>

      {saved.length > 0 && <section className="mt-6 rounded-2xl border bg-card p-5"><h2 className="text-xl">Active requirements</h2><ul className="mt-3 space-y-2 text-sm">{saved.map((q) => <li key={q.id}>{q.name} · {cap(q.crop)} · {q.minTonnes} t · {q.deadline}</li>)}</ul></section>}
      <h2 className="mt-10 mb-4 text-xl">{t("Best-fitting lots")}</h2>
      {results.length === 0 && <p className="rounded-2xl border border-dashed p-6 text-muted-foreground">No {f.crop} residue is listed right now.</p>}
      <div className="grid gap-4 md:grid-cols-2">{results.map(({ m, score }) => (
        <article key={m.lot.id} className="rounded-2xl border bg-card p-5">
          <div className="flex items-center gap-4"><ScoreRing score={score} />
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-lg">{m.lot.village}</h3>{m.eligible ? <Pill tone="ok">Meets your needs</Pill> : <Pill tone="warn">Partial fit</Pill>}</div>
              <p className="text-sm text-muted-foreground">{m.lot.farmer} · {m.lot.tonnes} t · {m.lot.storage} storage · {m.lot.id}</p></div></div>
          <ul className="mt-3 space-y-1 text-sm">{m.reasons.map((r) => <li key={r} className="flex gap-1.5"><Check className="mt-0.5 size-4 shrink-0 text-ok-foreground" />{r}</li>)}
            {m.gaps.map((r) => <li key={r} className="flex gap-1.5"><X className="mt-0.5 size-4 shrink-0 text-destructive" />{r}</li>)}</ul>
        </article>))}</div>
    </>
  );
}
