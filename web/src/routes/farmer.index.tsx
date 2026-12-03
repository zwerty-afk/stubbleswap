import { createFileRoute, Link } from "@tanstack/react-router";
import { CloudRain, Wind, ArrowRight, AlertTriangle, Handshake, Wheat, Truck, IndianRupee } from "lucide-react";
import { PageHead, Pill, StatRow } from "@/components/app/AppShell";
import { Timeline } from "@/components/app/Timeline";
import { short, useStore } from "@/lib/stubbleswap/store";
import { cap, inr } from "@/lib/stubbleswap/market";
import { queryPoint, useFeed, type Clock, type Forecast, type CurrentWeather, formatTime } from "@/lib/stubbleswap/live";
import { useTranslate } from "@/lib/stubbleswap/locale";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/farmer/")({ head: () => meta("Farmer · Today", "What needs your attention today: offers, lots and pickups."), component: Today });

function Today() {
  const t = useTranslate();
  const member = useStore((s) => s.member);
  const field = useStore((s) => s.fields[0]);
  const point = field ? queryPoint(field.lat, field.lon) : null;
  const forecast = useFeed<Forecast>(point ? "/api/live/rain?" + point : null)?.data;
  const weather = useFeed<CurrentWeather>(point ? "/api/live/weather?" + point : null)?.data;
  const requirements = useStore((s) => s.requirements);
  const lots = useStore((s) => s.lots);
  const clocks = useFeed<Record<string, Clock>>("/api/workspace/lot-clock")?.data;
  const ids = new Set(lots.map((l) => l.id));
  const offers = useStore((s) => s.offers).filter((o) => ids.has(o.lotId) && (o.status === "pending" || o.status === "countered"));
  const pickups = useStore((s) => s.pickups).filter((p) => ids.has(p.lotId) && p.step !== "delivered" && p.step !== "declined");
  const attention = lots.filter((l) => l.state === "open").sort((a, b) => (clocks?.[a.id]?.remaining ?? Infinity) - (clocks?.[b.id]?.remaining ?? Infinity));
  return (
    <>
      <PageHead eyebrow={`Welcome back, ${member?.name.split(" ")[0] ?? ""}`} title="Here's what needs you today">
        {offers.length} open offer{offers.length === 1 ? "" : "s"}, {attention.length} lot{attention.length === 1 ? "" : "s"} to check and {pickups.length} pickup{pickups.length === 1 ? "" : "s"} on the way.
      </PageHead>
      <StatRow stats={[
        { icon: Handshake, label: "Open offers", value: String(offers.length), hint: "Respond before they expire" },
        { icon: IndianRupee, label: "Best offer", value: offers.length ? inr(Math.max(...offers.map((o) => o.rounds[o.rounds.length - 1]!.pricePerTonne))) : "—", hint: "per tonne" },
        { icon: Wheat, label: "Residue listed", value: `${lots.reduce((a, l) => a + l.tonnes, 0)} t`, hint: `${lots.length} lot${lots.length === 1 ? "" : "s"}` },
        { icon: Truck, label: "Pickups on the way", value: String(pickups.length), hint: "Tracked live" },
      ]} />
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-4 lg:col-span-2">
          <h2 className="text-xl">{t("Offers waiting on you")}</h2>
          {offers.map((o) => { const r = o.rounds[o.rounds.length - 1]!; return (
            <article key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-lg border bg-card p-5">
              <div className="min-w-0"><p className="text-sm text-muted-foreground">{o.buyer} · {short(o.lotId)} · expires in {o.expiresInDays} day{o.expiresInDays === 1 ? "" : "s"}</p>
                <p className="mt-1 text-3xl">{inr(r.pricePerTonne)}<span className="text-base text-muted-foreground"> /t × {r.tonnes} t</span></p>
                <p className="text-sm">{o.status === "countered" ? `You countered — waiting for ${o.buyer}` : `About ${inr(r.pricePerTonne * r.tonnes)} before collection costs`}</p></div>
              <Link to="/farmer/offers" className="flex items-center gap-1 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">Respond <ArrowRight className="size-4" /></Link>
            </article>); })}
          {offers.length === 0 && <p className="rounded-lg border border-dashed p-5 text-muted-foreground">No open offers right now.</p>}
          <h2 className="pt-4 text-xl">{t("Lots to check")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">{attention.map((l) => (
            <article key={l.id} className="rounded-lg border bg-card p-4">
              <p className="flex items-center gap-2 font-medium"><AlertTriangle className="size-4 text-primary" /> {short(l.id)} · {cap(l.crop)} · {l.tonnes} t</p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {clocks?.[l.id] && <>
                  <li>Estimated sell-by date {clocks[l.id].deadline} · {clocks[l.id].lossPercent.toFixed(1)}% quality loss</li>
                  {clocks[l.id].salePrice != null && <li>Estimated retained value {inr(Math.round(clocks[l.id].salePrice!))}/t based on an open offer</li>}
                  {clocks[l.id].coverTonight && <li className="font-semibold text-primary">Cover the stack tonight. Rain is forecast for this field.</li>}
                </>}
                {!clocks?.[l.id] && <li>Storage forecast unavailable for this lot.</li>}
                {(l.moisturePct ?? 0) > 20 && <li>Moisture {l.moisturePct}% is above most buyers' limit.</li>}
                {l.moisturePct == null && <li>Moisture not recorded — buyers can't match this lot.</li>}
                {l.clearanceDeadlineDays != null && l.clearanceDeadlineDays <= 7 && <li>Your clearance deadline is in {l.clearanceDeadlineDays} days.</li>}
              </ul></article>))}</div>
          <h2 className="pt-4 text-xl">{t("Pickups")}</h2>
          {pickups.length === 0 && <p className="rounded-lg border border-dashed p-5 text-muted-foreground">No pickups in progress.</p>}
          {pickups.map((p) => <article key={p.id} className="rounded-lg border bg-card p-5"><p className="mb-4 text-sm"><b>{short(p.lotId)}</b> · {p.transporter ?? "Transporter not assigned yet"} · {p.date}</p><Timeline step={p.step} /></article>)}
        </section>
        <aside className="space-y-4">
          <div className="rounded-lg bg-ink p-5 text-ink-foreground">
            <p className="text-xs tracking-widest text-ink-muted uppercase">Weather{field ? " · " + field.village : ""}</p>
            <p className="mt-3 flex items-center gap-2 text-3xl"><CloudRain className="size-6 text-ember" /> {forecast ? `${forecast.mm.toFixed(1)} mm` : "—"}</p>
            <p className="text-sm text-ink-muted">{field ? "Rain forecast for the next ~24 hours" : "Add a field to see its forecast."}</p>
            {weather && <p className="mt-3 flex items-center gap-2 text-sm"><Wind className="size-4" /> {(weather.wind * 3.6).toFixed(0)} km/h · humidity {weather.humidity}%</p>}
            {forecast && <p className="mt-3 text-[11px] text-ink-muted">OpenWeather · {formatTime(forecast.fetchedAt)} IST</p>}
          </div>
          <div className="rounded-lg border bg-card p-5">
            <p className="text-lg">Active buyer requirements</p>
            <ul className="mt-2 space-y-2 text-sm">{requirements.slice(0, 6).map((q) => <li key={q.id} className="flex justify-between gap-2"><span>{q.name} · {cap(q.crop)}</span><Pill tone="ok">{inr(q.pricePerTonne)}/t</Pill></li>)}</ul>
            {!requirements.length && <p className="mt-2 text-sm text-muted-foreground">No active requirements yet.</p>}
          </div>
          <Link to="/farmer/listings" className="block rounded-lg border-2 border-dashed border-primary p-5 text-center font-medium text-primary">+ Publish new residue</Link>
        </aside>
      </div>
    </>
  );
}
