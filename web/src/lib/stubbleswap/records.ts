import type { OfferRound, OfferStatus, PickupStep } from "./market";

export interface Offer { id: string; lotId: string; buyer: string; status: OfferStatus; rounds: OfferRound[]; expiresInDays: number; terms: string; poolId?: string }
export interface Pool { id: string; buyer: string; crop: string; lotIds: string[]; pricePerTonne: number; status: "proposed" | "confirmed" }
export interface Pickup { id: string; agreementRef: string; lotId: string; transporter: string | null; vehicle: string | null; step: PickupStep; evidence: string | null; date: string }
export interface Certificate { ref: string; lotId: string; farmer: string; village: string; issuedOn: string; validUntil: string; status: "valid" | "revoked" | "expired" }
