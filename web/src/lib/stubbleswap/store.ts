import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { post, request, type Member } from "./api";
import type { Certificate, Offer, Pickup, Pool } from "./records";
import { workspaceLotNames } from "../../../../lib/lot-names";
import { cap, type Crop, type Lot, type Requirement } from "./market";

type Row = Record<string, unknown> & { id: string };
export type Payload = { member: Member; demo?: boolean; records: Record<string, Row[]> };
export type NamedLot = Lot & { label: string };
export type FieldRecord = { id: string; name: string; village: string; acres: number; crop: Crop; lat: number; lon: number };
export type SavedRequirement = Requirement & { name: string; place: string; deadline: string };
const days = (date: unknown) => date ? Math.ceil((Date.parse(String(date)) - Date.now()) / 86400000) : null;
const date = (value: unknown) => typeof value === "string" ? value.slice(0, 10) : "";
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const short = (id: string) => id.slice(0, 8);
export const crops = ["rice", "wheat", "sugarcane", "cotton", "maize", "millet", "pulses", "oilseeds", "other"] as const;

function adapt({ member, records: r, demo }: Payload) {
  const rows = (table: string) => r[table] ?? [];
  const fields: FieldRecord[] = rows("fields").map((f) => ({
    id: f.id, name: String(f.name), village: String(f.place), acres: Number(f.acres), crop: String(f.crop).toLowerCase() as Crop, lat: Number(f.lat), lon: Number(f.lon),
  }));
  const fieldById = new Map(fields.map((field) => [field.id, field]));
  const pledges = rows("pledges");
  const lotDetails = rows("lot_details");
  const lotNames = workspaceLotNames(r);
  const lots: NamedLot[] = [...rows("supply"), ...rows("listings")].map((item) => {
    const f = fieldById.get(String(item.field_id));
    const deadline = pledges.find((p) => p.field_id === item.field_id)?.deadline;
    return {
      id: item.id, label: lotNames[item.id] ?? "Crop residue", farmerId: String(item.owner ?? ""), farmer: f ? member.name : "Marketplace farmer",
      crop: f?.crop ?? String(item.crop).toLowerCase() as Crop, village: f?.village ?? String(item.place ?? ""),
      lat: f?.lat ?? Number(item.lat), lng: f?.lon ?? Number(item.lon), tonnes: Number(item.tonnes),
      moisturePct: item.moisture == null ? null : Number(item.moisture),
      storage: item.storage_cover === "open" || item.storage_cover === "covered" ? item.storage_cover : "unknown",
      storedDays: item.stored_since ? Math.max(0, -(days(item.stored_since) ?? 0)) : null,
      clearanceDeadlineDays: days(deadline ?? item.clearance_deadline), state: String(item.state ?? "open"), storedSince: date(item.stored_since),
    };
  });
  const tonnesByLot = new Map([...lotDetails.map((lot) => [lot.id, Number(lot.tonnes)] as const), ...lots.map((lot) => [lot.id, lot.tonnes] as const)]);
  const requirements: SavedRequirement[] = rows("requirements").map((q) => ({
    id: q.id, name: String(q.name), place: String(q.place), deadline: date(q.deadline), buyerId: String(q.owner),
    buyer: q.owner === member.id ? member.name : String(q.name), crop: String(q.crop).toLowerCase() as Crop,
    minTonnes: Number(q.tonnes), maxMoisturePct: Number(q.max_moisture), radiusKm: Number(q.radius_km),
    lat: Number(q.lat), lng: Number(q.lon), pricePerTonne: Number(q.price),
  })).filter((q) => q.deadline >= today());
  const reqById = new Map(requirements.map((q) => [q.id, q]));
  const bids = rows("bids");
  const bidById = new Map(bids.map((bid) => [bid.id, bid]));
  const contracts = rows("contracts");
  const contractById = new Map(contracts.map((row) => [row.id, row]));
  const offers: Offer[] = bids.filter((b) => b.state !== "countered").map((b) => {
    const lotId = String(b.listing_id);
    const qty = tonnesByLot.get(lotId) ?? Number(contracts.find((c) => c.listing_id === lotId)?.tonnes ?? 0);
    const expiresInDays = days(b.expires_at) ?? 0;
    const rounds: Offer["rounds"] = [];
    const visited = new Set<string>();
    let poolId: string | undefined;
    for (let bid: Row | undefined = b; bid && !visited.has(bid.id); bid = bidById.get(String(bid.previous_bid))) {
      visited.add(bid.id);
      if (typeof bid.pool_ref === "string") poolId = bid.pool_ref;
      rounds.unshift({ by: bid.proposed_by === bid.farmer ? "farmer" : "buyer", pricePerTonne: Number(bid.price), tonnes: qty, at: String(bid.created_at) });
    }
    return {
      id: b.id, lotId, lotName: lotNames[lotId] ?? "Crop residue", requirementId: String(b.requirement_id), buyer: b.buyer === member.id ? member.name : reqById.get(String(b.requirement_id))?.name ?? "Buyer",
      status: b.state === "accepted" || b.state === "declined" ? b.state : Date.parse(String(b.expires_at)) <= Date.now() ? "expired" : b.proposed_by === member.id ? "countered" : "pending",
      rounds, expiresInDays, terms: "Pickup date agreed after acceptance", poolId,
    };
  });
  const poolOffers = new Map<string, Offer[]>();
  for (const offer of offers) {
    if (!offer.poolId) continue;
    const group = poolOffers.get(offer.poolId) ?? [];
    group.push(offer);
    poolOffers.set(offer.poolId, group);
  }
  const pools: Pool[] = [...poolOffers].map(([id, items]) => ({ id, offers: items }));
  const providers = rows("providers");
  const vehicles = rows("vehicles");
  const lotByPickup = new Map(lotDetails.map((item) => [String(item.pickup_contract_id), item.id]));
  const pickups: Pickup[] = rows("collections").map((p) => {
    const agreementRef = String(p.contract_id);
    const lotId = String(contractById.get(agreementRef)?.listing_id ?? lotByPickup.get(agreementRef) ?? "");
    return {
    id: p.id, agreementRef, lotId, lotName: lotNames[lotId] ?? "Crop residue",
    transporter: p.provider === member.id ? member.name : String(providers.find((provider) => provider.id === p.provider)?.name ?? "Assigned transporter"),
    vehicle: p.vehicle_id ? String(vehicles.find((v) => v.id === p.vehicle_id)?.registration ?? "Vehicle confirmed") : null,
    step: p.state as Pickup["step"], evidence: typeof p.evidence === "string" ? p.evidence : null, date: date(p.pickup_date),
    };
  });
  const certificates: Certificate[] = rows("certificates").map((c) => ({
    ref: c.id, lotId: String(c.collection_id ?? ""), farmer: member.name, village: String(c.locality ?? c.public_summary ?? ""),
    issuedOn: date(c.issued_at), validUntil: date(c.expires_at),
    status: c.status === "revoked" ? "revoked" : date(c.expires_at) < today() ? "expired" : "valid",
  }));
  return {
    member, demo: Boolean(demo), fields, lots, lotNames, requirements, offers, pools, pickups, certificates,
    providers, vehicles, contracts, pledges, notifications: rows("notifications"), payments: rows("payments"),
  };
}

type State = Omit<ReturnType<typeof adapt>, "member"> & { member: Member | null };
const initial: State = {
  member: null, demo: false, fields: [], lots: [], lotNames: {}, requirements: [], offers: [], pools: [],
  pickups: [], certificates: [], providers: [], vehicles: [], contracts: [], pledges: [], notifications: [], payments: [],
};
let state = initial;
let pendingRefresh: Promise<void> | undefined;
let sessionVersion = 0;
const subscriptions = new Set<() => void>();
const subscribe = (notify: () => void) => { subscriptions.add(notify); return () => subscriptions.delete(notify); };
export const getState = () => state;
export const useStore = <T,>(select: (value: State) => T) => select(useSyncExternalStore(subscribe, getState));

export function startWorkspace(data?: Payload) {
  sessionVersion += 1;
  pendingRefresh = undefined;
  state = data ? adapt(data) : initial;
  subscriptions.forEach((notify) => notify());
}

export function refreshWorkspace() {
  if (!pendingRefresh) {
    const version = sessionVersion;
    pendingRefresh = request<Payload>("/api/workspace/data").then((data) => {
      if (version !== sessionVersion) return;
      state = adapt(data);
      subscriptions.forEach((notify) => notify());
    }).finally(() => { if (version === sessionVersion) pendingRefresh = undefined; });
  }
  return pendingRefresh;
}

export async function mutate(action: string, body: unknown, message?: string) {
  try {
    const result = await post<{id: string}>("/api/workspace/" + action, body);
    if (message) toast.success(message);
    // An in-flight refresh may predate the write.
    await pendingRefresh?.catch(() => undefined);
    await refreshWorkspace().catch(() => toast.error("Saved. Reload to see the latest data."));
    return result;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Could not save. Try again.");
    return null;
  }
}

export const hasActiveOffer = (offer: Offer) => offer.status === "pending" || offer.status === "countered";

export function offerExpiry(deadline: string) {
  const end = Date.parse(deadline + "T23:59:59+05:30");
  return new Date(Math.min(Date.now() + 3 * 86400000, end)).toISOString();
}

export const actions = {
  addField: (f: { name: string; place: string; acres: number; crop: Crop; lat: number; lon: number; harvest_date: string }) =>
    mutate("fields", { ...f, crop: cap(f.crop) }, "Field added"),
  respond: (id: string, action: "accept" | "decline" | "counter", price?: number) =>
    mutate(action, action === "counter" ? { id, price } : { id }, "Offer updated"),
  makeOffer: (listing_id: string, requirement: SavedRequirement, price: number) =>
    mutate("offer", { listing_id, requirement_id: requirement.id, price, expires_at: offerExpiry(requirement.deadline) }, "Offer sent"),
  proposePool: (offers: { listing_id: string; price: number }[], requirement: SavedRequirement) =>
    mutate("pool", { requirement_id: requirement.id, expires_at: offerExpiry(requirement.deadline), offers }, "Pooled offers sent"),
};
