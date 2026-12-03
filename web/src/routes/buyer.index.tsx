import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flame, Droplets, Clock, Target, Layers, AlarmClock, CloudRain } from "lucide-react";
import { PageHead, Pill, StatRow } from "@/components/app/AppShell";
import { MakeOffer } from "@/components/app/MakeOffer";
import { useRequirement } from "@/components/app/RequirementPicker";
import { post } from "@/lib/stubbleswap/api";
import { short, useStore } from "@/lib/stubbleswap/store";
import { formatTime, type Signal as LiveSignal } from "@/lib/stubbleswap/live";
import { cap, matchLot } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/buyer/")({ head: () => meta("Priority procurement", "Eligible residue lots that need attention, with the reasons and data timestamps."), component: Priority });

const urgency = (lot: { clearanceDeadlineDays: number | null }, signal?: LiveSignal) =>
  Math.min(lot.clearanceDeadlineDays ?? Infinity, signal?.days ?? Infinity);

function Priority() {
  const { requirement: req, picker } = useRequirement();
  const lots = useStore((s) => s.lots);
  const member = useStore((s) => s.member);
  const [feed, setFeed] = useState<{ id: string; signals?: LiveSignal[]; error?: string } | null>(null);
  const requirementId = req?.id;
  useEffect(() => {
    if (!requirementId) return;
    const controller = new AbortController();
    const load = () => void post<{ signals: LiveSignal[] }>("/api/workspace/priority", { requirementId }, controller.signal)
      .then(({ signals }) => setFeed({ id: requirementId, signals }))
      .catch((error) => { if (!controller.signal.aborted) setFeed({ id: requirementId, error: error.message }); });
    load();
    const timer = setInterval(load, 5 * 60 * 1000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [requirementId]);
  if (!req) return <><PageHead title="Lots to collect soon" />{picker}</>;
  const current = feed?.id === req.id ? feed : null;
  const signals = new Map(current?.signals?.map((signal) => [signal.id, signal]));
  const items = lots.map((lot) => ({ lot, match: matchLot(lot, req), signal: signals.get(lot.id) }))
    .filter((item) => item.match.eligible)
    .sort((a, b) => urgency(a.lot, a.signal) - urgency(b.lot, b.signal) || (b.signal?.nearby ?? -1) - (a.signal?.nearby ?? -1) || a.match.distanceKm - b.match.distanceKm);
  const forecasts = items.flatMap(({ signal }) => signal?.rain == null ? [] : [signal.rain]);
  return (
    <>
      <PageHead eyebrow={member?.name} title="Lots to collect soon">Matching your {cap(req.crop)} order. Lots with upcoming clearance dates or short storage windows appear first. Nearby thermal activity is shown with its source and observation time.</PageHead>
      {picker}
      <StatRow stats={[
        { icon: Layers, label: "Matching lots", value: String(items.length), hint: `Within ${req.radiusKm} km` },
        { icon: Target, label: "Tonnes available", value: `${items.reduce((a, p) => a + p.lot.tonnes, 0)} t`, hint: cap(req.crop) },
        { icon: AlarmClock, label: "Collect within 3 days", value: current?.signals ? String(items.filter((p) => urgency(p.lot, p.signal) <= 3).length) : "—" },
        { icon: CloudRain, label: "Highest local rain forecast", value: forecasts.length ? `${Math.max(...forecasts).toFixed(1)} mm` : "—", hint: "OpenWeather · next ~24 hours" },
      ]} />
      {!items.length && <p className="rounded-lg border border-dashed p-5 text-muted-foreground">No matching lots are available for this requirement.</p>}
      {items.length > 0 && !current && <p role="status" className="mb-4 text-sm text-muted-foreground">Loading forecast and satellite signals…</p>}
      {current?.error && <p role="status" className="mb-4 text-sm text-muted-foreground">{current.error}</p>}
      <ol className="space-y-4">{items.map(({ lot, match, signal }, i) => (
        <li key={lot.id} className="rise overflow-hidden rounded-2xl border bg-card transition hover:shadow-lg" style={{ animationDelay: `${i * 70}ms` }}>
          <div className="p-6">
            <Pill tone={urgency(lot, signal) <= 3 ? "fire" : "muted"}>{urgency(lot, signal) <= 3 ? "Collect soon" : "Matching supply"}</Pill>
            <h2 className="mt-2 text-xl">{cap(lot.crop)} residue · {lot.tonnes} t <span className="text-base text-muted-foreground">· {lot.village} · {short(lot.id)}</span></h2>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <Signal icon={Clock} title="Collection timing" items={[
                ...(lot.clearanceDeadlineDays != null ? [`Field clearance due in ${Math.max(0, lot.clearanceDeadlineDays)} days`] : []),
                ...(signal?.days != null ? [`Estimated ${signal.days} days until the quality threshold`] : []),
              ]} empty="Collection timing unavailable" />
              <Signal icon={Flame} tone="fire" title="Nearby thermal detections" items={signal?.nearby ? [`${signal.nearby} detections in the last 24 hours within 25 km`] : []}
                empty={signal?.nearby === 0 ? "No thermal detections reported within 25 km" : "Detection data unavailable"}
                foot={signal?.newest ? `${signal.source ?? "NASA FIRMS"} · latest ${formatTime(signal.newest)} IST` : undefined} />
              <Signal icon={Droplets} title="Storage & spoilage" items={signal?.loss == null ? [] : [`Estimated quality loss ${signal.loss.toFixed(1)}%`, `${signal.rain?.toFixed(1)} mm rain forecast · ${lot.storage} storage`]} empty="Forecast unavailable"
                foot={signal?.rainFrom && signal.rainTo ? `Forecast ${formatTime(signal.rainFrom)} to ${formatTime(signal.rainTo)} IST` : undefined} />
              <Signal icon={Target} title="Fit with your requirement" items={match.reasons} empty="" />
            </div>
            <div className="mt-4 grid items-center gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
              <p className="text-xs text-muted-foreground">Storage forecasts are estimates. Satellite detections can have several causes.</p>
              <div className="flex flex-wrap gap-2"><Link to="/buyer/supply" className="rounded-md border px-3 py-1.5 text-sm">View supply</Link><MakeOffer lot={lot} requirementId={req.id} price={req.pricePerTonne} /></div>
            </div>
          </div>
        </li>
      ))}</ol>
    </>
  );
}

function Signal({ icon: Icon, title, items, empty, foot, tone }: { icon: typeof Flame; title: string; items: string[]; empty: string; foot?: string; tone?: "fire" }) {
  return (
    <div className={`rounded-xl p-3 ${tone === "fire" && items.length ? "bg-fire text-fire-foreground" : "bg-muted"}`}>
      <p className="flex items-center gap-1.5 font-medium"><Icon className="size-4" /> {title}</p>
      {items.length ? <ul className="mt-1 space-y-0.5">{items.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="mt-1 opacity-70">{empty}</p>}
      {foot && <p className="mt-1 text-xs opacity-80">{foot}</p>}
    </div>
  );
}
