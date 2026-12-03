// Pure marketplace rules: matching, priority signals. No I/O.
export type Crop = "rice" | "wheat" | "sugarcane" | "cotton" | "maize" | "millet" | "pulses" | "oilseeds" | "other";
export type Storage = "covered" | "open" | "unknown";

export interface Lot {
  id: string; farmerId: string; farmer: string; crop: Crop; village: string;
  lat: number; lng: number; tonnes: number; moisturePct: number | null;
  state?: string; storedSince?: string; storage: Storage; storedDays: number | null; clearanceDeadlineDays: number | null;
}
export interface Requirement {
  id: string; buyerId: string; buyer: string; crop: Crop; minTonnes: number; maxMoisturePct: number;
  radiusKm: number; lat: number; lng: number; pricePerTonne: number;
}
export interface Detection { id: string; lat: number; lng: number; observedAt: string; source: string; confidence: "low" | "nominal" | "high"; }
export interface Weather { rainMm72h: number; humidityPct: number; windKmh: number; observedAt: string; }

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371, r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

export interface Match<T extends Lot = Lot> { lot: T; requirement: Requirement; distanceKm: number; reasons: string[]; gaps: string[]; eligible: boolean; }

/** Crop must match; within radius; moisture known and under the limit. Small lots are poolable, not ineligible. */
export function matchLot<T extends Lot>(lot: T, req: Requirement): Match<T> {
  const d = distanceKm(lot, req);
  const reasons: string[] = [], gaps: string[] = [];
  const cropOk = lot.crop === req.crop;
  (cropOk ? reasons : gaps).push(cropOk ? cap(lot.crop) : `Crop is ${lot.crop}, needs ${req.crop}`);
  const inRadius = d <= req.radiusKm;
  (inRadius ? reasons : gaps).push(inRadius ? `${d} km · within ${req.radiusKm} km radius` : `${d} km · outside ${req.radiusKm} km radius`);
  let moistOk = false;
  if (lot.moisturePct == null) gaps.push("Moisture not recorded");
  else if (lot.moisturePct <= req.maxMoisturePct) { moistOk = true; reasons.push(`Moisture ${lot.moisturePct}% meets ≤${req.maxMoisturePct}%`); }
  else gaps.push(`Moisture ${lot.moisturePct}% above ${req.maxMoisturePct}% limit`);
  const quantityOk = lot.tonnes <= req.minTonnes;
  if (!quantityOk) gaps.push(`Whole lot exceeds ${req.minTonnes} t required`);
  else if (lot.tonnes === req.minTonnes) reasons.push(`${lot.tonnes} t covers the requirement`);
  else reasons.push(`${lot.tonnes} t · poolable with other lots`);
  return { lot, requirement: req, distanceKm: d, reasons, gaps, eligible: cropOk && inRadius && moistOk && quantityOk };
}

/**
 * 0–100 fit of a lot to a buyer's needs. Wrong crop scores 0.
 * Distance 35 (full within half the radius, falling to 0 at the edge), moisture 35 (unknown 10, over limit 0),
 * quantity 20 (share of the minimum), storage 10 (covered 10, unknown 5, open 2).
 */
export function matchScore(lot: Lot, req: Requirement): number {
  if (lot.crop !== req.crop) return 0;
  const d = distanceKm(lot, req);
  const dist = d <= req.radiusKm / 2 ? 35 : d >= req.radiusKm ? 0 : 35 * (1 - (d - req.radiusKm / 2) / (req.radiusKm / 2));
  const moist = lot.moisturePct == null ? 10 : lot.moisturePct <= req.maxMoisturePct ? 35 : 0;
  const qty = 20 * Math.min(1, lot.tonnes / Math.max(req.minTonnes, 0.1));
  const store = lot.storage === "covered" ? 10 : lot.storage === "unknown" ? 5 : 2;
  return Math.round(dist + moist + qty + store);
}

export interface PriorityItem {
  lot: Lot; spoilage: string[]; fireExposure: string[]; deadline: string | null;
  compatibility: string[]; nearbyDetections: { count: number; nearestKm: number | null; latest: string | null; source: string | null };
  rank: number;
}

/** Spoilage and fire-exposure signals are kept separate. Neither implies intent to burn. */
export function priorityFor(lot: Lot, req: Requirement, detections: Detection[], weather: Weather, radiusKm = 15): PriorityItem {
  const spoilage: string[] = [], fireExposure: string[] = [];
  let rank = 0;
  if (lot.storage === "open" && weather.rainMm72h > 5) { spoilage.push(`Open storage with ${weather.rainMm72h} mm rain forecast in 72 h`); rank += 3; }
  else if (lot.storage === "open") { spoilage.push("Open storage needs review"); rank += 1; }
  if (lot.moisturePct != null && lot.moisturePct > 20) { spoilage.push(`Moisture ${lot.moisturePct}% — risk of rot in storage`); rank += 2; }
  if (lot.storedDays != null && lot.storedDays > 21) { spoilage.push(`Stored ${lot.storedDays} days`); rank += 1; }
  const near = detections.map((d) => distanceKm(lot, d)).filter((k) => k <= radiusKm);
  const nearDet = detections.filter((d) => distanceKm(lot, d) <= radiusKm).sort((a, b) => b.observedAt.localeCompare(a.observedAt));
  if (near.length) { fireExposure.push(`${near.length} thermal detection${near.length > 1 ? "s" : ""} within ${radiusKm} km`); rank += 2 + Math.min(near.length, 3); }
  const dry = lot.moisturePct != null && lot.moisturePct < 15;
  if (dry && weather.rainMm72h < 2 && weather.windKmh >= 15) { fireExposure.push(`Dry residue, no rain and ${weather.windKmh} km/h wind`); rank += 2; }
  let deadline: string | null = null;
  if (lot.clearanceDeadlineDays != null && lot.clearanceDeadlineDays <= 7) { deadline = `Farmer's clearance deadline in ${lot.clearanceDeadlineDays} day${lot.clearanceDeadlineDays === 1 ? "" : "s"}`; rank += 7 - lot.clearanceDeadlineDays + 2; }
  const m = matchLot(lot, req);
  if (m.eligible) rank += 2;
  return { lot, spoilage, fireExposure, deadline, compatibility: [...m.reasons, ...m.gaps], rank,
    nearbyDetections: { count: near.length, nearestKm: near.length ? Math.min(...near) : null, latest: nearDet[0]?.observedAt ?? null, source: nearDet[0]?.source ?? null } };
}

export function rankPriority(lots: Lot[], req: Requirement, det: Detection[], w: Weather): PriorityItem[] {
  return lots.map((l) => priorityFor(l, req, det, w)).filter((p) => p.rank > 0).sort((a, b) => b.rank - a.rank);
}

export type OfferStatus = "pending" | "countered" | "accepted" | "declined" | "expired";
export interface OfferRound { by: "buyer" | "farmer"; pricePerTonne: number; tonnes: number; at: string; }
export function nextOfferStatus(current: OfferStatus, action: "accept" | "decline" | "counter"): OfferStatus {
  if (current !== "pending" && current !== "countered") throw new Error(`Offer is ${current}`);
  return action === "accept" ? "accepted" : action === "decline" ? "declined" : "countered";
}

export const pickupSteps = ["assigned", "confirmed", "picked_up", "delivered"] as const;
export type PickupStep = (typeof pickupSteps)[number] | "declined";
export function nextPickupStep(s: PickupStep): (typeof pickupSteps)[number] | null {
  if (s === "declined") return null;
  const i = pickupSteps.indexOf(s);
  return pickupSteps[i + 1] ?? null;
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** Group compatible lots within a pickup cluster, then apportion the budget by dry tonnes. */
export function suggestLoad(lots: Lot[], limit: number, radiusKm = 15): string[] {
  let best: Lot[] = [];
  let bestTonnes = 0;
  let bestDistance = Infinity;
  for (const anchor of lots) {
    const nearby = lots.map((lot) => ({ lot, km: distanceKm(anchor, lot) })).filter(({ km }) => km <= radiusKm)
      .sort((a, b) => a.km - b.km || b.lot.tonnes - a.lot.tonnes);
    const chosen: Lot[] = [];
    let tonnes = 0;
    let distance = 0;
    for (const { lot, km } of nearby) {
      if (tonnes + lot.tonnes > limit || chosen.some((member) => distanceKm(member, lot) > radiusKm)) continue;
      chosen.push(lot); tonnes += lot.tonnes; distance += km;
    }
    if (chosen.length >= 2 && (tonnes > bestTonnes || (tonnes === bestTonnes && distance < bestDistance))) {
      best = chosen; bestTonnes = tonnes; bestDistance = distance;
    }
  }
  return best.map(({ id }) => id);
}

export function poolRates<T extends Lot>(lots: T[], budgetPerTonne: number, byDryWeight: boolean) {
  const gross = lots.reduce((total, lot) => total + lot.tonnes, 0);
  const dryFraction = (lot: Lot) => 1 - (lot.moisturePct ?? 0) / 100;
  const dry = lots.reduce((total, lot) => total + lot.tonnes * dryFraction(lot), 0);
  return lots.map((lot) => ({
    lot,
    price: Math.round(100 * (byDryWeight && dry > 0 ? gross * budgetPerTonne * dryFraction(lot) / dry : budgetPerTonne)) / 100,
  }));
}
