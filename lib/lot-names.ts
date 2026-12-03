type Row = Record<string, unknown> & { id: string };
type Description = { label: string; storedSince: string };

const residues: Record<string, string> = {
  rice: "Paddy straw", wheat: "Wheat straw", maize: "Maize stalks", sugarcane: "Sugarcane residue",
  cotton: "Cotton stalks", millet: "Millet stalks", pulses: "Pulses residue", oilseeds: "Oilseed residue",
};
const weightFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 });

function describe(crop: unknown, place: unknown, tonnes: unknown) {
  const key = String(crop).trim().toLowerCase();
  const cropName = Object.hasOwn(residues, key) ? residues[key] : "Crop residue";
  const location = typeof place === "string" ? place.split(",").map((part) => part.trim()).find(Boolean) : undefined;
  const weight = Number(tonnes);
  return [cropName, location?.toLowerCase() === "current location" ? undefined : location, Number.isFinite(weight) && weight > 0 ? weightFormat.format(weight) + " t" : undefined]
    .filter(Boolean).join(" · ");
}

export function workspaceLotNames(records: Record<string, Row[]>): Record<string, string> {
  const fields = new Map(records.fields?.map((field) => [field.id, field]));
  const lots = new Map<string, Description>();

  for (const lot of [...(records.lot_details ?? []), ...(records.supply ?? []), ...(records.listings ?? [])]) {
    const field = fields.get(String(lot.field_id));
    if (!field && !lot.crop && lots.has(lot.id)) continue;
    lots.set(lot.id, {
      label: describe(field?.crop ?? lot.crop, field?.place ?? lot.place, lot.tonnes),
      storedSince: lot.stored_since instanceof Date ? lot.stored_since.toISOString() : typeof lot.stored_since === "string" ? lot.stored_since : "",
    });
  }

  const groups = new Map<string, [string, Description][]>();
  for (const entry of lots) {
    const label = entry[1].label;
    const group = groups.get(label) ?? [];
    group.push(entry);
    groups.set(label, group);
  }

  const names: Record<string, string> = {};
  for (const [label, group] of groups) {
    group.sort(([idA, a], [idB, b]) => a.storedSince.localeCompare(b.storedSince) || idA.localeCompare(idB));
    group.forEach(([id], index) => { names[id] = group.length > 1 ? `${label} · Batch ${index + 1}` : label; });
  }
  return names;
}
