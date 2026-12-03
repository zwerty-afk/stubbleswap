import { useEffect, useState } from "react";
import { request } from "./api";

export type Forecast = { mm: number; from: string; to: string; fetchedAt: string; window: { from: string; to: string } | null };
export type CurrentWeather = { location: string; temperature: number; conditions?: string; wind: number; humidity: number; observedAt: string };
export type Clock = { lossPercent: number; remaining: number; deadline: string; coverTonight: boolean; salePrice?: number };
export type Signal = { id: string; km: number; days: number | null; loss: number | null; rain: number | null; rainFrom: string | null; rainTo: string | null; nearby: number | null; newest: string | null; source: string | null };
export const queryPoint = (lat: number, lon: number) => new URLSearchParams({ lat: String(lat), lon: String(lon) });
export const formatTime = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));

export function useFeed<T>(path: string | null) {
  const [state, setState] = useState<{ path: string; data?: T; error?: string } | null>(null);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    function load() {
      if (!path) return;
      void request<T>(path, { signal: controller.signal }).then((data) => setState({ path, data })).catch((error) => {
        if (!controller.signal.aborted) setState({ path, error: error.message });
      });
    }
    load();
    const timer = setInterval(load, 5 * 60 * 1000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [path]);
  return state?.path === path ? state : null;
}
