export const collectionsByRole = {
  farmer:["fields","listings","requirements","bids","contracts","pledges","collections","certificates","payments","notifications"],
  buyer:["requirements","bids","contracts","collections","payments","notifications"],
  logistics:["vehicles","collections","notifications"],
  admin:["profiles","fields","listings","requirements","bids","contracts","pledges","vehicles","collections","certificates","payments","audit_log","notifications"],
} as const;
export type Role = keyof typeof collectionsByRole;
