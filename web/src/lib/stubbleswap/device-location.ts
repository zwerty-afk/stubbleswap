import { useSyncExternalStore } from "react";

type Point = { lat: number; lon: number };
let point: Point | null = null;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
export const useDeviceLocation = () => useSyncExternalStore(subscribe, () => point);
export function setDeviceLocation(value: Point | null) {
  point = value;
  for (const listener of listeners) listener();
}
