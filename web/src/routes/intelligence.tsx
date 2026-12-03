import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHead } from "@/components/app/AppShell";
import { PublicNav } from "@/components/app/PublicNav";
import { PlaceField, type Place } from "@/components/app/PlaceField";
import { GeoMap, type Hotspot } from "@/components/app/GeoMap";
import { formatTime, queryPoint, useFeed, type Forecast } from "@/lib/stubbleswap/live";
import { meta } from "@/lib/stubbleswap/meta";

export const Route = createFileRoute("/intelligence")({ head: () => meta("Live India field map", "NASA FIRMS thermal detections and local forecasts."), component: LiveMap });
const empty: Hotspot[] = [];

function LiveMap() {
  const [place, setPlace] = useState<Place | null>(null);
  const feed = useFeed<{ observations: Hotspot[]; source: string; period: string }>("/api/live/hotspots");
  const query = place ? queryPoint(place.lat, place.lon) : null;
  const forecast = useFeed<Forecast>(query ? "/api/live/rain?" + query : null);
  const scenes = useFeed<{ products: { id: string; observedAt: string }[] }>(query ? "/api/live/sentinel?" + query : null);
  const observations = feed?.data?.observations ?? empty;
  return (
    <div className="app-canvas min-h-screen">
      <PublicNav />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <PageHead eyebrow="Live data" title="India field map">Satellite thermal detections and local weather to help plan collection. Thermal detections can have several causes.</PageHead>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section>
            <GeoMap observations={observations} point={place ?? undefined} onPick={(point) => setPlace({ ...point, label: `${point.lat.toFixed(3)}, ${point.lon.toFixed(3)}` })} />
            <p role="status" className="mt-3 text-sm text-muted-foreground">{feed?.error ?? (feed?.data ?
              `${feed.data.source} · ${observations.length.toLocaleString("en-IN")} detections · ${feed.data.period}` : "Loading NASA FIRMS detections…")}</p>
            {observations[0] && <p className="mt-1 text-xs text-muted-foreground">Latest detection {formatTime(observations[0].observedAt)} IST</p>}
          </section>
          <aside className="space-y-4 rounded-2xl border bg-card p-5">
            <h2 className="text-xl">Check a location</h2>
            <PlaceField key={place?.label === undefined ? "search" : place.label} value={place} onChange={setPlace} />
            {place && <>
              <p className="border-t pt-3 text-sm">{forecast?.data ? `${forecast.data.mm.toFixed(1)} mm rain forecast over ~24 hours · OpenWeather` : forecast?.error ?? "Loading forecast…"}</p>
              <p className="border-t pt-3 text-sm">{scenes?.data?.products[0] ? `Latest Sentinel-2 scene · ${formatTime(scenes.data.products[0].observedAt)} IST` : scenes?.error ?? (scenes?.data ? "No recent Sentinel-2 scenes returned." : "Checking Sentinel-2 catalog…")}</p>
            </>}
          </aside>
        </div>
      </main>
    </div>
  );
}
