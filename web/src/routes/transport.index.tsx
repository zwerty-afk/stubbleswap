import { useTranslate } from "@/lib/stubbleswap/locale";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LocalWeather } from "@/components/app/LocalWeather";
import { PageHead } from "@/components/app/AppShell";
import { Field, SelectField } from "@/components/app/Field";
import { Timeline } from "@/components/app/Timeline";
import { Button } from "@/components/ui/button";
import { mutate, short, useStore } from "@/lib/stubbleswap/store";
import { nextPickupStep } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/transport/")({ head: () => meta("My pickups", "Confirm, pick up and deliver assigned collections."), component: Mine });
const label = { confirmed: "Confirm pickup", picked_up: "Mark picked up", delivered: "Mark delivered" } as const;

function Mine() {
  const t = useTranslate();
  const pickups = useStore((s) => s.pickups);
  const vehicles = useStore((s) => s.vehicles);
  const [evidence, setEvidence] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [vehicle, setVehicle] = useState({ registration: "", capacity: "", service_area: "" });
  const [busy, setBusy] = useState(false);
  const move = async (id: string, state: string, fields = {}) => {
    setBusy(true); await mutate("collection", { id, state, ...fields }, "Pickup updated"); setBusy(false);
  };
  return (<>
    <PageHead eyebrow="My pickups" title="Your assigned pickups">Confirm a job, mark it loaded and record delivery evidence.</PageHead>
    {!pickups.length && <p className="mb-5 rounded-lg border border-dashed p-5 text-muted-foreground">No assigned pickups yet.</p>}
    <div className="space-y-4">{pickups.map((p) => {
      const next = nextPickupStep(p.step);
      const vehicleId = selected[p.id] ?? vehicles[0]?.id ?? "";
      return <article key={p.id} className="rounded-lg border bg-card p-6">
        <h2 className="text-xl">Pickup {short(p.id)}</h2><p className="mb-5 text-sm text-muted-foreground">Agreement {short(p.agreementRef)} · {p.date}</p>
        <Timeline step={p.step} />
        {next && next !== "assigned" && <div className="mt-5 flex flex-wrap items-end gap-3">
          {next === "confirmed" && <SelectField label="Vehicle" value={vehicleId} onChange={(e) => setSelected({ ...selected, [p.id]: e.target.value })}>
            <option value="">Choose a vehicle</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{String(v.registration)}</option>)}
          </SelectField>}
          {next === "delivered" && <Field label="Delivery evidence" value={evidence[p.id] ?? ""} onChange={(e) => setEvidence({ ...evidence, [p.id]: e.target.value })} placeholder="e.g. Weighbridge slip 11.8 t" />}
          <Button disabled={busy || (next === "confirmed" && !vehicleId) || (next === "delivered" && (evidence[p.id] ?? "").trim().length < 8)} onClick={() => void move(p.id, next, next === "confirmed" ? { vehicle_id: vehicleId } : next === "delivered" ? { evidence: evidence[p.id] } : {})}>{t(label[next])}</Button>
          {next === "confirmed" && <Button variant="ghost" disabled={busy} onClick={() => void move(p.id, "declined")}>{t("Decline")}</Button>}
        </div>}
        {p.evidence && <p className="mt-4 rounded-lg bg-ok p-3 text-sm text-ok-foreground">{p.evidence}</p>}
      </article>;
    })}</div>
    <div className="mt-6 max-w-xl"><LocalWeather /></div>
    <section className="mt-6 rounded-2xl border bg-card p-6">
      <h2 className="text-xl">{t("My vehicles")}</h2>
      {vehicles.length > 0 && <ul className="mt-3 space-y-2 text-sm">{vehicles.map((v) => <li key={v.id}>{String(v.registration)} · {String(v.capacity)} t · {String(v.service_area)}</li>)}</ul>}
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Field label="Vehicle registration" value={vehicle.registration} onChange={(e) => setVehicle({ ...vehicle, registration: e.target.value })} />
        <Field label="Capacity" suffix="tonnes" inputMode="decimal" value={vehicle.capacity} onChange={(e) => setVehicle({ ...vehicle, capacity: e.target.value })} />
        <Field label="Service area" value={vehicle.service_area} onChange={(e) => setVehicle({ ...vehicle, service_area: e.target.value })} />
      </div>
      <Button className="mt-4" disabled={busy || vehicle.registration.trim().length < 2 || vehicle.service_area.trim().length < 2 || !(Number(vehicle.capacity) > 0)} onClick={async () => {
        setBusy(true);
        if (await mutate("vehicles", { ...vehicle, capacity: Number(vehicle.capacity) }, "Vehicle registered")) setVehicle({ registration: "", capacity: "", service_area: "" });
        setBusy(false);
      }}>{t("Register vehicle")}</Button>
    </section>
  </>);
}
