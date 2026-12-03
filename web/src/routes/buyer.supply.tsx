import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { PageHead, Pill } from "@/components/app/AppShell";
import { MakeOffer } from "@/components/app/MakeOffer";
import { useRequirement } from "@/components/app/RequirementPicker";
import { useStore } from "@/lib/stubbleswap/store";
import { cap, inr, matchLot } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/buyer/supply")({ head: () => meta("Matched supply", "Residue lots matched to your requirement with clear reasons."), component: Supply });

function Supply() {
  const [showAll, setShowAll] = useState(false);
  const { requirement: req, picker } = useRequirement();
  const lots = useStore((s) => s.lots);
  if (!req) return <><PageHead eyebrow="Matched supply" title="Supply that fits your requirement" />{picker}</>;
  const matches = lots.map((l) => matchLot(l, req)).sort((a, b) => Number(b.eligible) - Number(a.eligible) || a.distanceKm - b.distanceKm);
  const shown = showAll ? matches : matches.filter((m) => m.eligible);
  return (
    <>
      <PageHead eyebrow="Matched supply" title="Supply that fits your requirement" />
      {picker}
      <div className="mb-6 grid grid-cols-2 gap-px sm:grid-cols-4 overflow-hidden rounded-lg border bg-border text-sm">
        {[["Requirement", req.name], ["Crop", cap(req.crop)], ["Moisture limit", `≤ ${req.maxMoisturePct}%`], ["Radius · price", `${req.radiusKm} km · ${inr(req.pricePerTonne)}/t`]].map(([k, v]) => <div key={k} className="bg-card p-4"><p className="text-muted-foreground">{k}</p><p className="text-lg">{v}</p></div>)}
      </div>
      <label className="mb-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Show lots that don't match too</label>
      {!shown.length && <p className="rounded-lg border border-dashed p-5 text-muted-foreground">No matching lots are available.</p>}
      <div className="grid gap-4 md:grid-cols-2">{shown.map((m) => (
        <article key={m.lot.id} className={`rounded-lg border bg-card p-5 ${m.eligible ? "" : "opacity-70"}`}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><h2 className="truncate text-xl">{m.lot.id} · {m.lot.village}</h2>{m.eligible ? <Pill tone="ok">Match</Pill> : <Pill>Not eligible</Pill>}</div>
          <p className="text-sm text-muted-foreground">{m.lot.farmer} · {m.lot.tonnes} t · {m.lot.storage} storage</p>
          <p className="mt-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">Why this matches</p>
          <ul className="mt-1 space-y-1 text-sm">{m.reasons.map((r) => <li key={r} className="flex gap-1.5"><Check className="mt-0.5 size-4 shrink-0 text-ok-foreground" />{r}</li>)}
            {m.gaps.map((r) => <li key={r} className="flex gap-1.5"><X className="mt-0.5 size-4 shrink-0 text-destructive" />{r}</li>)}</ul>
          {m.eligible && <div className="mt-4"><MakeOffer lot={m.lot} requirementId={req.id} price={req.pricePerTonne} /></div>}
        </article>))}</div>
    </>
  );
}
