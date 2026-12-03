import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHead, Pill } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { useRequirement } from "@/components/app/RequirementPicker";
import { actions, useStore } from "@/lib/stubbleswap/store";
import { inr, matchLot } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/buyer/pools")({ head: () => meta("Pooled purchases", "Group small compatible lots into one bulk purchase."), component: Pools });

function Pools() {
  const { requirement: req, picker } = useRequirement();
  const lots = useStore((s) => s.lots); const pools = useStore((s) => s.pools); const acc = useStore((s) => s.poolAcceptance);
  const small = lots.filter((l) => req && l.tonnes < req.minTonnes && matchLot(l, req).eligible);
  const [pick, setPick] = useState<string[]>([]); const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  if (!req) return <><PageHead eyebrow="Pooled purchases" title="Build one load from nearby lots" />{picker}</>;
  const total = lots.filter((l) => pick.includes(l.id)).reduce((a, l) => a + l.tonnes, 0);
  return (
    <>
      <PageHead eyebrow="Pooled purchases" title="Build a truckload from small lots">Pick compatible small lots and propose one price per tonne. Each farmer accepts or declines their own part; the pool goes ahead with those who accept.</PageHead>
      {picker}
      <section className="rounded-lg border bg-card p-6">
        <h2 className="text-xl">Small lots that fit {req.id}</h2>
        <ul className="mt-3 divide-y">{small.map((l) => <li key={l.id}><label className="flex items-center gap-3 py-2.5 text-sm"><input type="checkbox" checked={pick.includes(l.id)} onChange={(e) => setPick(e.target.checked ? [...pick, l.id] : pick.filter((x) => x !== l.id))} />
          <span className="w-16 font-medium">{l.id}</span><span className="flex-1">{l.farmer} · {l.village}</span><span>{l.tonnes} t · {l.moisturePct}%</span></label></li>)}</ul>
        <div className="mt-4 flex items-end gap-4 border-t pt-4"><div><p className="text-sm text-muted-foreground">Pool total</p><p className="text-2xl">{total} t <span className="text-sm text-muted-foreground">/ {req.minTonnes} t needed</span></p></div>
          <label className="text-sm">₹ per tonne<input value={price || String(req.pricePerTonne)} onChange={(e) => setPrice(e.target.value)} className="mt-1 block h-9 w-28 rounded-md border bg-card px-3" /></label>
          <Button disabled={busy || pick.length < 2 || pick.some((id) => !small.some((lot) => lot.id === id)) || total > req.minTonnes || !(Number(price || req.pricePerTonne) > 0)} onClick={async () => {
            setBusy(true); if (await actions.proposePool(pick, req.id, Number(price || req.pricePerTonne))) setPick([]); setBusy(false);
          }}>Propose pool</Button></div>
      </section>
      <h2 className="mt-10 mb-3 text-2xl">Your pools</h2>
      <div className="space-y-4">{pools.map((p) => { const inPool = lots.filter((l) => p.lotIds.includes(l.id)); const agreed = inPool.filter((l) => acc[l.id] === "accepted");
        return <article key={p.id} className="rounded-lg border bg-card p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><h3 className="text-xl">{p.id} · {inr(p.pricePerTonne)}/t</h3><Pill tone="warn">{agreed.length}/{inPool.length} accepted</Pill></div>
          <table className="mt-3 w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th className="py-1 font-medium">Lot</th><th className="font-medium">Farmer</th><th className="font-medium">Tonnes</th><th className="font-medium">Their terms</th><th className="font-medium">Status</th></tr></thead>
            <tbody>{inPool.map((l) => <tr key={l.id} className="border-t"><td className="py-2">{l.id}</td><td>{l.farmer}</td><td>{l.tonnes} t</td><td>{inr(p.pricePerTonne * l.tonnes)}</td><td><Pill tone={acc[l.id] === "accepted" ? "ok" : acc[l.id] === "declined" ? "fire" : "muted"}>{acc[l.id] ?? "pending"}</Pill></td></tr>)}</tbody></table>
          <p className="mt-3 text-sm text-muted-foreground">Confirmed so far: {agreed.reduce((a, l) => a + l.tonnes, 0)} t</p>
        </article>; })}</div>
    </>
  );
}
