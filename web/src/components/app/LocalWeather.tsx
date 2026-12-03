import { useState } from "react";
import { CloudRain, LocateFixed, Wind } from "lucide-react";
import { formatTime, queryPoint, useFeed, type CurrentWeather, type Forecast } from "@/lib/stubbleswap/live";
import { setDeviceLocation, useDeviceLocation } from "@/lib/stubbleswap/device-location";

export function LocalWeather({ field }: { field?: { lat: number; lon: number; village: string } }) {
  const device = useDeviceLocation();
  const [locationStatus, setLocationStatus] = useState("");
  const [locating, setLocating] = useState(false);
  const selected = device ?? field;
  const point = selected ? queryPoint(selected.lat, selected.lon) : null;
  const forecast = useFeed<Forecast>(point ? "/api/live/rain?" + point : null);
  const weather = useFeed<CurrentWeather>(point ? "/api/live/weather?" + point : null);
  const forecastData = forecast?.data;
  const current = weather?.data;
  function locate() {
    if (!navigator.geolocation) { setLocationStatus("Location is unavailable on this device."); return; }
    setLocating(true); setLocationStatus("");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocating(false);
      if (coords.latitude < 6 || coords.latitude > 38 || coords.longitude < 67 || coords.longitude > 98) {
        setLocationStatus("Live location weather is available across India."); return;
      }
      setDeviceLocation({ lat: Math.round(coords.latitude * 1000) / 1000, lon: Math.round(coords.longitude * 1000) / 1000 });
    }, () => {
      setLocating(false); setLocationStatus("Location access is unavailable. Check your browser permissions.");
    }, { timeout: 8000, maximumAge: 300000 });
  }
  return <section className="rounded-lg bg-ink p-5 text-ink-foreground">
    <p className="text-xs font-medium tracking-wide text-ink-muted uppercase">Live weather</p>
    <h2 className="mt-1 text-lg font-medium">{device ? (current?.location || "Current location") : field ? field.village : "Your location"}</h2>
    <p className="text-xs text-ink-muted">{device ? "Device location" : field ? "Saved field location" : "Share your location to check conditions."}</p>
    <button type="button" disabled={locating} onClick={locate} className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg bg-ink-foreground/10 px-3 text-sm hover:bg-ink-foreground/20"><LocateFixed className="size-4" />{locating ? "Finding location…" : device ? "Update current location" : "Use my current location"}</button>
    {device && field && <button type="button" className="ml-2 mt-2 min-h-9 text-sm underline" onClick={() => setDeviceLocation(null)}>Use field</button>}
    {locationStatus && <p role="status" className="mt-2 text-xs text-ink-muted">{locationStatus}</p>}
    {selected && <>
      {current && <>
        <p className="mt-4 text-2xl">{Math.round(current.temperature)}°C <span className="text-sm capitalize text-ink-muted">{current.conditions}</span></p>
        <p className="mt-2 flex items-center gap-2 text-sm"><Wind className="size-4" /> {(current.wind * 3.6).toFixed(0)} km/h · {current.humidity}% humidity</p>
      </>}
      {!current && <p className="mt-3 text-sm text-ink-muted">{weather?.error ? "Current conditions are temporarily unavailable." : "Loading live conditions…"}</p>}
      {forecastData && <>
        <p className="mt-3 flex items-center gap-2 text-sm"><CloudRain className="size-4 text-ember" /> {forecastData.mm.toFixed(1)} mm rain forecast over about 24 hours</p>
        <div className="mt-4 rounded-lg bg-ink-foreground/10 p-3">
          <p className="text-sm font-semibold text-ember">Lower-rain pickup window</p>
          <p className="mt-1 text-sm">{forecastData.window ? `${formatTime(forecastData.window.from)} – ${formatTime(forecastData.window.to)} IST` : "No lower-rain window identified in this forecast."}</p>
          <p className="mt-2 text-xs text-ink-muted">Based on OpenWeather rain probability and volume. Check field access before dispatch.</p>
        </div>
      </>}
      {forecast?.error && <p className="mt-3 text-xs text-ink-muted">Pickup forecast temporarily unavailable.</p>}
      {current && <p className="mt-3 text-xs text-ink-muted">OpenWeather · observed {formatTime(current.observedAt)} IST</p>}
    </>}
  </section>;
}
