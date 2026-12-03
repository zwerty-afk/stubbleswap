import { z } from "zod";
import { credential, upstream, ProviderError } from "./provider";
import type { Point } from "./domain";

const forecastData = z.object({
  list: z.array(z.object({
    dt: z.number().positive(),
    pop: z.number().min(0).max(1).optional(),
    rain: z.object({ "3h": z.number().nonnegative().optional() }).optional(),
  })).min(8),
});

export type RainSlot = { from: string; to: string; mm: number; probability: number | null };

export function pickupWindow(slots: RainSlot[], now = Date.now()) {
  const dry = (item: RainSlot) => item.probability !== null && item.probability <= 0.35 && item.mm <= 0.1;
  for (const [index, slot] of slots.entries()) {
    if (!dry(slot) || Date.parse(slot.to) - now < 2 * 3600000) continue;
    let last = slot;
    for (const adjacent of slots.slice(index + 1)) {
      if (!dry(adjacent) || Date.parse(adjacent.from) !== Date.parse(last.to)) break;
      last = adjacent;
    }
    return { from: new Date(Math.max(now, Date.parse(slot.from))).toISOString(), to: last.to };
  }
  return null;
}

export async function rainForecast({ lat, lon }: Point) {
  const url = new URL("https://api.openweathermap.org/data/2.5/forecast");
  url.search = new URLSearchParams({ lat: String(lat), lon: String(lon), appid: credential("WEATHER_API_KEY"), cnt: "8" }).toString();
  const response = await upstream(url, { next: { revalidate: 900 } });
  const data = forecastData.safeParse(await response.json());
  if (!data.success) throw new ProviderError("Rain forecast unavailable.", 502);
  const slots: RainSlot[] = data.data.list.map((item) => ({
    from: new Date((item.dt - 10800) * 1000).toISOString(), to: new Date(item.dt * 1000).toISOString(),
    mm: item.rain?.["3h"] ?? 0, probability: item.pop ?? null,
  }));
  return {
    mm: slots.reduce((sum, item) => sum + item.mm, 0), source: "OpenWeather", fetchedAt: new Date().toISOString(),
    from: slots[0].from, to: slots.at(-1)!.to, window: pickupWindow(slots),
  };
}
