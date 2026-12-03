import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { planCollection, planToCsv } from "@/lib/stubbleswap/planner";
import { useStore } from "@/lib/stubbleswap/store";
import { useRequirement } from "@/components/app/RequirementPicker";
import { queryPoint, useFeed, type Forecast } from "@/lib/stubbleswap/live";
import { matchLot } from "@/lib/stubbleswap/market";

export const Route = createFileRoute("/buyer/planning")({
  head: () => ({ meta: [{ title: "Collection planning — StubbleSwap" }, { name: "description", content: "Rank lots for collection by spoilage risk and truck capacity." },
    { property: "og:title", content: "Collection planning — StubbleSwap" }, { property: "og:description", content: "Weather-aware collection order." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Planner,
});

function Planner() {
  const [cap, setCap] = useState(10);
  const { requirement, picker } = useRequirement();
  const lots = useStore((s) => s.lots);
  const lotNames = useStore((s) => s.lotNames);
  const forecast = useFeed<Forecast>(requirement ? "/api/live/rain?" + queryPoint(requirement.lat, requirement.lng) : null);
  const rainMm = forecast?.data?.mm ?? null;
  const plan = useMemo(() => planCollection({ lots: requirement ? lots.filter((lot) => matchLot(lot, requirement).eligible)
    .map((lot) => ({ id: lot.id, tonnes: lot.tonnes, storageAgeDays: lot.storedDays, moisturePct: lot.moisturePct, storage: lot.storage })) : [],
    rainMmNext72h: rainMm, truckCapacityTonnes: cap }), [lots, requirement, cap, rainMm]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([planToCsv(plan, lotNames)], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "collection-plan.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-medium">Collection planning</h1>
      <p className="text-sm text-muted-foreground">The planner orders matching lots by storage urgency and allocates up to your truck capacity. It uses the live forecast near your collection area.</p>
      {picker}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm"><span>Truck capacity (tonnes)</span>
          <input type="number" min={0} value={cap} onChange={(e) => setCap(Number(e.target.value))} className="h-11 w-full rounded-lg border bg-card px-3" /></label>
        <div className="text-sm"><p>Live rainfall · next ~24 h</p><p className="mt-1 rounded-lg border bg-card px-3 py-2">{rainMm == null ? "Forecast unavailable" : `${rainMm.toFixed(1)} mm from OpenWeather`}</p></div>
      </div>
      <ol className="space-y-3">{plan.map((p, i) => (
        <li key={p.id} className="rounded-xl border bg-card p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <h2 className="font-medium">{i + 1}. {lotNames[p.id] ?? "Crop residue"}</h2>
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs text-accent-foreground">Urgency {p.score}/100</span>
          </div>
          <p className="mt-1 text-sm">Collect <b>{p.allocatedTonnes} t</b> · remaining {p.remainingTonnes} t</p>
          {p.reasons.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground">{p.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
          {p.actions.length > 0 && <ul className="mt-2 text-sm text-primary">{p.actions.map((a) => <li key={a}>→ {a}</li>)}</ul>}
        </li>))}</ol>
      <Button disabled={!plan.length} onClick={download}><Download aria-hidden /> Download plan</Button>
    </div>
  );
}
