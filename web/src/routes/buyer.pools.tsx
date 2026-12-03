import { useTranslate } from "@/lib/stubbleswap/locale";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHead, Pill } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { useRequirement } from "@/components/app/RequirementPicker";
import { actions, hasActiveOffer, short, useStore, type SavedRequirement } from "@/lib/stubbleswap/store";
import { inr, matchLot, poolRates, suggestLoad, type Lot } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/buyer/pools")({ head: () => meta("Pooled purchases", "Group small compatible lots into one bulk purchase."), component: Pools });

function Pools() {
  const { requirement, picker } = useRequirement();
  const lots = useStore((s) => s.lots);
  const pools = useStore((s) => s.pools);
  return <>
    <PageHead eyebrow="Pooled purchases" title="Build a truckload from small lots">Find neighbouring lots that fit one load. Offer each farmer a share based on the dry residue they contribute.</PageHead>
    {picker}
    {requirement && <PoolBuilder key={requirement.id} requirement={requirement} lots={lots} />}
    <h2 className="mt-10 mb-3 text-2xl">Your pools</h2>
    {!pools.length && <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Sent offers will appear here.</p>}
    <div className="space-y-4">{pools.map((pool) => {
      const accepted = pool.offers.filter((offer) => offer.status === "accepted");
      return <article key={pool.id} className="rounded-lg border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xl">Pool {short(pool.id)}</h3><Pill tone="warn">{accepted.length}/{pool.offers.length} accepted</Pill></div>
        <ul className="mt-4 divide-y">{pool.offers.map((offer) => {
          const round = offer.rounds.at(-1);
          return <li className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm" key={offer.id}>
            <span>Lot {short(offer.lotId)} · {inr(round?.pricePerTonne ?? 0)}/t</span>
            <Pill tone={offer.status === "accepted" ? "ok" : offer.status === "declined" ? "fire" : "muted"}>{offer.status}</Pill>
          </li>;
        })}</ul>
        <p className="mt-3 text-sm text-muted-foreground">Confirmed so far: {accepted.reduce((total, offer) => total + (offer.rounds.at(-1)?.tonnes ?? 0),0)} t</p>
      </article>;
    })}</div>
  </>;
}

function PoolBuilder({ requirement, lots }: { requirement: SavedRequirement; lots: Lot[] }) {
  const t = useTranslate();
  const offers = useStore((state) => state.offers);
  const candidates = useMemo(() => {
    const active = new Set(offers.filter(hasActiveOffer).map((offer) => offer.lotId));
    return lots.filter((lot) => !active.has(lot.id) && lot.tonnes < requirement.minTonnes && matchLot(lot, requirement).eligible);
  }, [lots, offers, requirement]);
  const committed = offers.filter((offer) => offer.requirementId === requirement.id && offer.status === "accepted")
    .reduce((sum, offer) => sum + (offer.rounds.at(-1)?.tonnes ?? 0), 0);
  const [picked, setPicked] = useState<string[]>([]);
  const [price, setPrice] = useState(String(requirement.pricePerTonne));
  const [capacity, setCapacity] = useState(String(Math.min(14, requirement.minTonnes)));
  const [byDryWeight, setByDryWeight] = useState(true);
  const [busy, setBusy] = useState(false);
  const limit = Math.max(0, Math.min(Number(capacity), requirement.minTonnes - committed));
  const suggested = useMemo(() => limit > 0 ? suggestLoad(candidates, limit) : [], [candidates, limit]);
  const selected = candidates.filter((lot) => picked.includes(lot.id));
  const rates = poolRates(selected, Number(price), byDryWeight);
  const total = selected.reduce((sum, lot) => sum + lot.tonnes, 0);

  return <section className="rounded-lg border bg-card p-6">
    <h2 className="text-xl">Small lots that fit {requirement.name}</h2>
    <div className="mt-4 flex flex-wrap items-end gap-3">
      <label className="text-sm">Truck capacity (t)<input value={capacity} inputMode="decimal" onChange={(e) => setCapacity(e.target.value)} className="mt-1 block h-9 w-28 rounded-md border bg-card px-3" /></label>
      <Button size="sm" variant="outline" disabled={busy || suggested.length < 2} onClick={() => setPicked(suggested)}>{t("Suggest nearby lots")}</Button>
    </div>
    <p className="mt-2 text-xs text-muted-foreground">Suggestions group lots up to 15 km apart within your truck capacity.</p>
    {!candidates.length && <p className="mt-4 text-sm text-muted-foreground">No eligible small lots for this requirement.</p>}
    <ul className="mt-3 divide-y">{candidates.map((lot) => <li key={lot.id}><label className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
      <input type="checkbox" checked={picked.includes(lot.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, lot.id] : picked.filter((id) => id !== lot.id))} />
      <span className="font-medium">{short(lot.id)}</span><span className="flex-1">{lot.village}</span><span>{lot.tonnes} t · {lot.moisturePct}% moisture</span>
    </label></li>)}</ul>
    <div className="mt-4 flex flex-wrap items-end gap-4 border-t pt-4">
      <div><p className="text-sm text-muted-foreground">Pool total</p><p className="text-2xl">{total} t <span className="text-sm text-muted-foreground">/ {limit || 0} t capacity</span></p></div>
      <label className="text-sm">Budget ₹ per tonne<input value={price} inputMode="decimal" onChange={(e) => setPrice(e.target.value)} className="mt-1 block h-9 w-28 rounded-md border bg-card px-3" /></label>
    </div>
    <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={byDryWeight} onChange={(e) => setByDryWeight(e.target.checked)} /> Split by dry weight</label>
    <p className="mt-1 text-xs text-muted-foreground">A farmer’s share is based on the tonnes of residue left after estimated water weight.</p>
    {rates.length > 0 && <ul className="mt-3 space-y-1 text-sm">{rates.map(({ lot, price: rate }) => <li key={lot.id}>{short(lot.id)} · {inr(rate)}/t · {inr(Math.round(lot.tonnes * rate * 100) / 100)} to farmer</li>)}</ul>}
    <Button className="mt-4" disabled={busy || selected.length < 2 || total > limit || !Number.isFinite(limit) || rates.some(({ price: rate }) => !(rate > 0 && rate <= 1000000))} onClick={async () => {
      setBusy(true);
      if (await actions.proposePool(rates.map(({ lot, price: rate }) => ({ listing_id: lot.id, price: rate })),requirement)) setPicked([]);
      setBusy(false);
    }}>{t("Propose pool")}</Button>
  </section>;
}
