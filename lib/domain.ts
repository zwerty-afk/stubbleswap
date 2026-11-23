export const crops = ["Rice", "Wheat", "Maize", "Sugarcane", "Cotton", "Millet", "Pulses", "Oilseeds", "Other"] as const;

export function economics(input: {
  tonnes: number; acres: number; moisture: number; price: number; distance: number;
  baling: number; loading: number; labour: number; haulage: number; other: number;
}) {
  const dryTonnes = input.tonnes * (1 - input.moisture / 100);
  const gross = input.price * input.tonnes;
  const transport = input.distance * input.haulage * input.tonnes;
  const collection = (input.baling + input.loading + input.labour) * input.tonnes + input.other;
  const cost = collection + transport;
  const net = gross - cost;
  return { dryTonnes, gross, transport, collection, cost, net, breakEven: input.tonnes > 0 ? cost / input.tonnes : null, perAcre: input.acres > 0 ? net / input.acres : null };
}

export function residue(hectares: number, yieldPerHa: number, ratio: number, efficiency: number) {
  const total = hectares * yieldPerHa * ratio;
  return { total, recoverable: total * efficiency / 100 };
}

export type Point = { lat: number; lon: number };
export function distanceKm(from: Point, to: Point) {
  const rad = Math.PI / 180;
  const a = Math.sin((to.lat - from.lat) * rad / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin((to.lon - from.lon) * rad / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function exposure(hotspots: number, humidity: number, wind: number, rain: number) {
  const factors = {
    nearbyThermalActivity: Math.min(55, hotspots * 9),
    lowHumidity: Math.max(0, 18 * (1 - humidity / 65)),
    wind: Math.min(17, wind * 2.5),
    dryWeather: Math.max(0, 10 - rain * 4),
  };
  const score = Math.round(Object.values(factors).reduce((sum, value) => sum + value, 0));
  return { factors, score, band: score < 25 ? "Low" : score < 50 ? "Moderate" : score < 75 ? "High" : "Critical" };
}

export function advice(price: number, cost: number, deadline: string, bids: number[], now = Date.now()) {
  const hours = (Date.parse(deadline) - now) / 3600000;
  const historical = bids.filter(value => Number.isFinite(value) && value > 0).sort((a,b) => a-b);
  const baseline = { hours, comparableBids: historical.length, netPerTonne: price - cost };
  if (!Number.isFinite(hours) || hours <= 0) return { ...baseline, action: "Expired", reason: "This offer is outside its decision window." };
  if (price <= cost) return { ...baseline, action: "Negotiate", target: Math.ceil(cost + 1), reason: "The current price does not cover your collection costs." };
  if (historical.length < 5) return { ...baseline, action: "Review offer", reason: "There are too few comparable bids to estimate the value of waiting." };
  const low = historical[Math.floor((historical.length - 1) * .25)];
  const high = historical[Math.floor((historical.length - 1) * .75)];
  const median = historical[Math.floor((historical.length - 1) / 2)];
  if (price >= median || hours <= 24) return { ...baseline, low, high, action: "Consider accepting", reason: "The price is at or above the historical median, or the offer expires within a day." };
  if (hours <= 72) return { ...baseline, low, high, target: median, action: "Negotiate", reason: "Comparable bids suggest room to negotiate within the remaining time." };
  return { ...baseline, low, high, action: "Consider waiting", reason: "The offer is below the recent median and more than three days remain." };
}
