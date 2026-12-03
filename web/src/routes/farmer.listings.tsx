import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, Wheat, Scale, Droplets, CalendarClock, Ruler } from "lucide-react";
import { PageHead, Pill } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { actions, crops, mutate, short, today, useStore } from "@/lib/stubbleswap/store";
import { cap, type Crop } from "@/lib/stubbleswap/market";
import { meta } from "@/lib/stubbleswap/meta";
import { useTranslate } from "@/lib/stubbleswap/locale";
import { Field, SelectField } from "@/components/app/Field";
import { PlaceField, type Place } from "@/components/app/PlaceField";
import { VoiceFill } from "@/components/app/VoiceFill";
import { PhotoGrade } from "@/components/app/PhotoGrade";

export const Route = createFileRoute("/farmer/listings")({ head: () => meta("Fields & residue", "Register fields and publish crop residue for buyers."), component: Listings });

function Listings() {
  const t = useTranslate();
  const fields = useStore((s) => s.fields);
  const lots = useStore((s) => s.lots);
  const [field, setField] = useState({ name: "", acres: "", crop: "rice" as Crop, harvest_date: today() });
  const [place, setPlace] = useState<Place | null>(null);
  const [f, setF] = useState({ field: fields[0]?.id ?? "", tonnes: "", moisture: "", storage: "covered", stored_since: today() });
  const [filled, setFilled] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [pledge, setPledge] = useState({ field: "", tonnes: "", deadline: "" });
  const pledges = useStore((s) => s.pledges);
  const upd = (k: keyof typeof f, val: string) => {
    setF((previous) => ({ ...previous, [k]: val }));
    setFilled((previous) => new Set([...previous].filter((key) => key !== k)));
  };
  const onVoice = (values: Record<string, unknown>) => {
    const patch: Partial<typeof f> = {};
    if (values.storage_cover === "open" || values.storage_cover === "covered") patch.storage = values.storage_cover;
    if (typeof values.tonnes === "number") patch.tonnes = String(values.tonnes);
    if (typeof values.moisture === "number") patch.moisture = String(values.moisture);
    if (typeof values.stored_since === "string") patch.stored_since = values.stored_since;
    setF((previous) => ({ ...previous, ...patch }));
    setFilled(new Set(Object.keys(patch)));
  };
  const publish = async () => {
    setBusy(true);
    const result = await mutate("list", { field_id: f.field, tonnes: Number(f.tonnes), moisture: Number(f.moisture), stored_since: f.stored_since, storage_cover: f.storage }, "Listing published");
    if (result) { setF((previous) => ({ ...previous, tonnes: "", moisture: "" })); setFilled(new Set()); }
    setBusy(false);
  };
  const addField = async () => {
    if (!place) return;
    setBusy(true);
    const result = await actions.addField({ ...field, acres: Number(field.acres), place: place.label, lat: place.lat, lon: place.lon });
    if (result) { setF((previous) => ({ ...previous, field: result.id })); setField({ name: "", acres: "", crop: "rice", harvest_date: today() }); }
    setBusy(false);
  };
  return (
    <>
      <PageHead eyebrow="Fields & residue" title="Turn residue into a listing">Add a field once, then publish each batch of residue with its quantity, moisture and storage.</PageHead>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-2xl border bg-card p-6">
          <h2 className="text-xl">{t("Publish residue")}</h2>
          <div className="mt-4"><VoiceFill form="list" example="Eight tonnes, 16 percent moisture, stored under cover" onFields={onVoice} /></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <SelectField label="Field" icon={MapPin} value={f.field} onChange={(e) => upd("field", e.target.value)}><option value="">{t("Choose a field")}</option>{fields.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</SelectField>
            <Field label="Crop" icon={Wheat} value={cap(fields.find((x) => x.id === f.field)?.crop ?? "")} readOnly />
            <Field label="Quantity" icon={Scale} suffix="tonnes" inputMode="decimal" value={f.tonnes} filled={filled.has("tonnes")} onChange={(e) => upd("tonnes", e.target.value)} />
            <Field label="Moisture" icon={Droplets} suffix="%" inputMode="decimal" value={f.moisture} filled={filled.has("moisture")} onChange={(e) => upd("moisture", e.target.value)} hint="Use your moisture meter reading" />
            <fieldset><legend className="mb-1.5 text-sm font-medium">{t("Storage")}</legend>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">{["covered", "open"].map((storage) => (
                <button type="button" key={storage} onClick={() => upd("storage", storage)} aria-pressed={f.storage === storage} className={`h-10 rounded-lg text-sm font-medium ${f.storage === storage ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{t(cap(storage))}</button>
              ))}</div></fieldset>
            <Field label="Stored since" type="date" max={today()} icon={CalendarClock} value={f.stored_since} filled={filled.has("stored_since")} onChange={(e) => upd("stored_since", e.target.value)} />
          </div>
          <Button className="mt-6 h-12 w-full rounded-xl text-base sm:w-auto sm:px-8" disabled={busy || !(Number(f.tonnes) > 0) || !f.field || !f.moisture.trim() || Number(f.moisture) < 0 || Number(f.moisture) > 100 || !f.stored_since || f.stored_since > today()} onClick={() => void publish()}>{t("Publish listing")}</Button>
        </section>
        <div className="space-y-6">
          <PhotoGrade />
          <section className="rounded-2xl border bg-card p-6">
            <h2 className="text-xl">{t("My fields")}</h2>
            <ul className="mt-3 space-y-2 text-sm">{fields.map((x) => <li key={x.id} className="flex justify-between border-b pb-2"><span>{x.name}</span><span className="text-muted-foreground">{x.acres} ac</span></li>)}</ul>
            <div className="mt-4 space-y-3">
              <VoiceFill form="fields" onFields={(values) => setField((previous) => ({
                name: typeof values.name === "string" ? values.name : previous.name,
                acres: typeof values.acres === "number" ? String(values.acres) : previous.acres,
                crop: typeof values.crop === "string" ? values.crop.toLowerCase() as Crop : previous.crop,
                harvest_date: typeof values.harvest_date === "string" ? values.harvest_date : previous.harvest_date,
              }))} />
              <Field label="Field name" icon={MapPin} value={field.name} onChange={(e) => setField({ ...field, name: e.target.value })} />
              <Field label="Size" icon={Ruler} suffix="acres" inputMode="decimal" value={field.acres} onChange={(e) => setField({ ...field, acres: e.target.value })} />
              <SelectField label="Crop" icon={Wheat} value={field.crop} onChange={(e) => setField({ ...field, crop: e.target.value as Crop })}>{crops.map((c) => <option key={c} value={c}>{cap(c)}</option>)}</SelectField>
              <Field label="Harvest date" type="date" value={field.harvest_date} onChange={(e) => setField({ ...field, harvest_date: e.target.value })} />
              <PlaceField value={place} onChange={setPlace} />
              <Button variant="outline" className="w-full" disabled={busy || !field.name.trim() || !(Number(field.acres) > 0) || !field.harvest_date || !place} onClick={() => void addField()}>{t("Add field")}</Button>
            </div>
          </section>
        </div>
      </div>
      <h2 className="mt-10 mb-3 text-xl">{t("My listings")}</h2>
      <div className="overflow-x-auto rounded-2xl border bg-card"><table className="w-full text-sm">
        <thead className="bg-muted text-left text-muted-foreground"><tr>{["Lot", "Crop", "Quantity", "Moisture", "Storage", "Clear by", "Status"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{t(h)}</th>)}</tr></thead>
        <tbody>{lots.map((l) => <tr key={l.id} className="border-t"><td className="px-4 py-3 font-medium">{short(l.id)}</td><td className="px-4 py-3">{cap(l.crop)}</td><td className="px-4 py-3">{l.tonnes} t</td>
          <td className="px-4 py-3">{l.moisturePct != null ? `${l.moisturePct}%` : <Pill tone="warn">Missing</Pill>}</td><td className="px-4 py-3">{l.storage === "open" ? <Pill tone="warn">Open</Pill> : cap(l.storage)}</td>
          <td className="px-4 py-3">{l.clearanceDeadlineDays != null ? `${l.clearanceDeadlineDays} days` : "—"}</td><td className="px-4 py-3"><Pill tone="ok">{l.state === "open" ? "Published" : cap(l.state ?? "")}</Pill></td></tr>)}</tbody>
      </table>{!lots.length && <p className="m-4 text-sm text-muted-foreground">Your published lots will appear here.</p>}</div>
      <section className="mt-6 rounded-2xl border bg-card p-6">
        <h2 className="text-xl">{t("Clean Field Pledge")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">Record when you plan to clear your field. A pledge does not issue a payment or certificate.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <SelectField label="Field" value={pledge.field} onChange={(e) => setPledge({ ...pledge, field: e.target.value })}><option value="">{t("Choose a field")}</option>{fields.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</SelectField>
          <Field label="Quantity" inputMode="decimal" suffix="tonnes" value={pledge.tonnes} onChange={(e) => setPledge({ ...pledge, tonnes: e.target.value })} />
          <Field label="Clear by" type="date" min={today()} value={pledge.deadline} onChange={(e) => setPledge({ ...pledge, deadline: e.target.value })} />
        </div>
        <Button className="mt-4" disabled={busy || !pledge.field || !(Number(pledge.tonnes) > 0) || pledge.deadline < today()} onClick={async () => {
          setBusy(true); const saved = await mutate("pledge", { field_id: pledge.field, tonnes: Number(pledge.tonnes), deadline: pledge.deadline }, "Pledge recorded");
          if (saved) setPledge({ field: "", tonnes: "", deadline: "" }); setBusy(false);
        }}>{t("Record pledge")}</Button>
        {pledges.length > 0 && <ul className="mt-4 space-y-1 text-sm">{pledges.map((item) => <li key={item.id}>{fields.find((f) => f.id === item.field_id)?.name ?? "Field"} · {String(item.tonnes)} t · {String(item.deadline).slice(0, 10)}</li>)}</ul>}
      </section>
    </>
  );
}
