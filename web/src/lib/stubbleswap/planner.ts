/**
 * Weather-aware collection priority.
 * EXPERIMENTAL rule-based estimate — not a trained or validated ML model.
 * Weights are business assumptions and must be validated with field data.
 */
export interface PlannerLot {
  id: string; tonnes: number; storageAgeDays: number | null;
  moisturePct: number | null; storage: "covered" | "open" | "unknown";
}
export interface PlannerInput { lots: PlannerLot[]; rainMmNext72h: number | null; truckCapacityTonnes: number; }
export interface PlannedLot {
  id: string; score: number; allocatedTonnes: number; remainingTonnes: number;
  reasons: string[]; actions: string[];
}

export function spoilageScore(l: PlannerLot, rainMm: number | null): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let s = 0;
  const age = l.storageAgeDays ?? 14;
  s += Math.min(age, 60) / 60 * 30;
  if (l.storageAgeDays == null) reasons.push("Storage date unknown — assumed 14 days");
  else if (age > 21) reasons.push(`Stored ${age} days`);
  const m = l.moisturePct ?? 18;
  s += Math.max(0, Math.min(m - 12, 25)) / 25 * 30;
  if (l.moisturePct == null) reasons.push("Moisture unknown — assumed 18%");
  else if (m > 20) reasons.push(`High moisture (${m}%)`);
  if (l.storage === "open") { s += 15; reasons.push("Stored in the open"); }
  if (l.storage === "unknown") s += 7;
  if (rainMm != null && rainMm > 0) {
    const exposure = l.storage === "covered" ? 0.3 : 1;
    const r = Math.min(rainMm, 50) / 50 * 25 * exposure;
    s += r;
    if (r > 5) reasons.push(`Rain forecast ${rainMm} mm in 72h`);
  }
  return { score: Math.round(Math.min(100, s)), reasons };
}

export function planCollection(input: PlannerInput): PlannedLot[] {
  let capacity = Math.max(0, input.truckCapacityTonnes);
  return input.lots
    .map((l) => ({ l, ...spoilageScore(l, input.rainMmNext72h) }))
    .sort((a, b) => b.score - a.score || b.l.tonnes - a.l.tonnes)
    .map(({ l, score, reasons }) => {
      const allocated = Math.min(capacity, l.tonnes);
      capacity -= allocated;
      const actions: string[] = [];
      if (l.storage !== "covered" && (input.rainMmNext72h ?? 0) > 0) actions.push("Cover bales with tarpaulin");
      if ((l.moisturePct ?? 0) > 20) actions.push("Raise bales off the ground for airflow");
      return { id: l.id, score, allocatedTonnes: round(allocated), remainingTonnes: round(l.tonnes - allocated), reasons, actions };
    });
}

const round = (n: number) => Math.round(n * 100) / 100;

export function planToCsv(plan: PlannedLot[], names?: Readonly<Record<string, string>>): string {
  const csvText = (value: string) => '"' + value.replaceAll('"', '""') + '"';
  const rows = plan.map((p, i) => [
    i + 1, names ? csvText(names[p.id] ?? "Crop residue") : p.id,
    p.score, p.allocatedTonnes, p.remainingTonnes, csvText(p.reasons.join("; ")),
    ...(names ? [p.id] : []),
  ].join(","));
  const header = "rank,lot,score,allocated_t,remaining_t,reasons" + (names ? ",reference" : "");
  return [header, ...rows].join("\n");
}
