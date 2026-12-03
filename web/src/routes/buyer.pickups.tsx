import { useTranslate } from "@/lib/stubbleswap/locale";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PaymentPanel } from "@/components/app/PaymentPanel";
import { PageHead } from "@/components/app/AppShell";
import { Field, SelectField } from "@/components/app/Field";
import { Timeline } from "@/components/app/Timeline";
import { Button } from "@/components/ui/button";
import { actions, mutate, today, useStore } from "@/lib/stubbleswap/store";
import { inr } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/buyer/pickups")({ head: () => meta("Transport & pickups", "Assign transport and track every collection."), component: Pickups });
function Pickups() {
  const t = useTranslate();
  const pickups = useStore((s) => s.pickups);
  const lotNames = useStore((s) => s.lotNames);
  const contracts = useStore((s) => s.contracts);
  const providers = useStore((s) => s.providers);
  const offers = useStore((s) => s.offers);
  const countered = offers.filter((item) => item.status === "pending");
  const [choices, setChoices] = useState<Record<string, { provider: string; pickup_date: string }>>({});
  const [pending, setPending] = useState(false);
  const unassigned = contracts.filter((c) => !pickups.some((p) => p.agreementRef === c.id && p.step !== "declined"));
  return (<>
    <PageHead eyebrow="Transport & pickups" title="From agreement to delivery">Review counteroffers, assign transport and track each collection.</PageHead>
    {countered.length > 0 && <section className="mb-5 space-y-3"><h2 className="text-lg">Counteroffers</h2>{countered.map((o) => (
      <article className="rounded-lg border bg-card p-5" key={o.id}><p>{o.lotName} · {inr(o.rounds.at(-1)?.pricePerTonne ?? 0)}/t</p>
        <div className="mt-3 flex gap-2"><Button onClick={() => void actions.respond(o.id,"accept")}>Accept</Button><Button variant="outline" onClick={() => void actions.respond(o.id,"decline")}>Decline</Button></div></article>
    ))}</section>}
    {!unassigned.length && !pickups.length && <p className="rounded-lg border border-dashed p-5 text-muted-foreground">Accepted agreements will appear here, ready for transport.</p>}
    <div className="space-y-4">{unassigned.map((c) => {
      const selected = choices[c.id] ?? { provider: "", pickup_date: today() };
      return <article key={c.id} className="rounded-lg border bg-card p-6">
        <h2 className="text-xl">Agreement · {lotNames[String(c.listing_id)] ?? "Crop residue"}</h2><p className="text-sm text-muted-foreground">{String(c.tonnes)} t · {inr(Number(c.amount))}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <SelectField label="Transporter" value={selected.provider} onChange={(e) => setChoices({ ...choices, [c.id]: { ...selected, provider: e.target.value } })}>
            <option value="">Choose a transporter</option>{providers.map((v) => <option key={v.id} value={v.id}>{String(v.name)} · {String(v.service_area)}</option>)}
          </SelectField>
          <Field label="Pickup date" type="date" min={today()} value={selected.pickup_date} onChange={(e) => setChoices({ ...choices, [c.id]: { ...selected, pickup_date: e.target.value } })} />
        </div>
        {!providers.length && <p className="mt-3 text-sm text-muted-foreground">No vehicles are registered yet.</p>}
        <Button className="mt-4" disabled={pending || !selected.provider || selected.pickup_date < today()} onClick={async () => {
          setPending(true); await mutate("assign", { contract_id: c.id, ...selected }, "Transport assigned"); setPending(false);
        }}>{t("Assign pickup")}</Button>
      </article>;
    })}</div>
    <div className="mt-5 space-y-4">{pickups.map((p) => (
      <article key={p.id} className="rounded-lg border bg-card p-6">
        <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div><h2 className="text-xl">Pickup · {p.lotName}</h2><p className="text-sm text-muted-foreground">{p.date} · {p.vehicle ?? "No vehicle yet"}</p></div>
          <p className="text-sm font-medium">{p.transporter}</p>
        </div>
        <Timeline step={p.step} />
        {p.evidence && <p className="mt-4 rounded-md bg-ok px-3 py-2 text-sm text-ok-foreground">Delivery evidence: {p.evidence}</p>}
      </article>))}</div>
    <PaymentPanel />
  </>);
}
