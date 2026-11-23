import { z } from "zod";
import { inIndia } from "./india";
import { credential, ProviderError, upstream } from "./provider";
import { distanceKm, exposure, type Point } from "./domain";

const cached = (revalidate: number) => ({ next: { revalidate } });
const mapKey = () => credential("NEXT_PUBLIC_MAPTILER_KEY");

export function location(params: URLSearchParams, a = "lat", b = "lon"): Point {
  const rawLat = params.get(a)?.trim();
  const rawLon = params.get(b)?.trim();
  const lat = Number(rawLat), lon = Number(rawLon);
  if (!rawLat || !rawLon || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < 6 || lat > 38 || lon < 67 || lon > 98) {
    throw new ProviderError("Choose a location in India.",400);
  }
  return {lat:Math.round(lat*10000)/10000,lon:Math.round(lon*10000)/10000};
}

export async function searchPlaces(query: string) {
  if (query.trim().length < 2 || query.length > 100) throw new ProviderError("Enter a village, district, or city name.",400);
  const url = new URL("https://api.maptiler.com/geocoding/" + encodeURIComponent(query.trim()) + ".json");
  url.search = new URLSearchParams({key:mapKey(),country:"in",limit:"6",language:"en"}).toString();
  const data = z.object({features:z.array(z.object({id:z.string(),place_name:z.string(),center:z.tuple([z.number(),z.number()])}))}).parse(await (await upstream(url,cached(3600))).json());
  return data.features.map(({id,place_name,center}) => ({id,label:place_name,lon:center[0],lat:center[1]}));
}

export async function weather(point: Point) {
  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.search = new URLSearchParams({lat:String(point.lat),lon:String(point.lon),units:"metric",appid:credential("WEATHER_API_KEY")}).toString();
  const data = z.object({
    dt:z.number(), name:z.string(), sys:z.object({country:z.string()}).optional(),
    main:z.object({temp:z.number(),humidity:z.number().min(0).max(100)}),
    wind:z.object({speed:z.number().nonnegative()}),
    rain:z.object({"1h":z.number().nonnegative().optional()}).optional(),
    weather:z.array(z.object({description:z.string()})),
  }).parse(await (await upstream(url,cached(600))).json());
  return {location:data.name,temperature:data.main.temp,humidity:data.main.humidity,wind:data.wind.speed,rain:data.rain?.["1h"] ?? 0,conditions:data.weather[0]?.description,observedAt:new Date(data.dt*1000).toISOString(),source:"OpenWeather"};
}

export type Hotspot = Point & { observedAt:string; confidence:string; frp:number|null };
export function parseFirms(csv: string): Hotspot[] {
  const [first,...rows] = csv.trim().split(/\r?\n/);
  const keys = first.replace(/^\uFEFF/,"").split(",").map(value => value.trim().replaceAll('"',""));
  const required = ["latitude","longitude","acq_date","acq_time","confidence","frp"];
  const indexes = required.map(key => keys.indexOf(key));
  if (indexes.some(index => index < 0)) throw new ProviderError("NASA FIRMS returned an invalid feed.",502);
  return rows.flatMap(row => {
    const cells = row.split(",").map(value => value.trim().replaceAll('"',""));
    const [latitude,longitude,date,time,confidence,frp] = indexes.map(index => cells[index]);
    const lat = Number(latitude), lon = Number(longitude);
    if (!latitude || !longitude || !Number.isFinite(lat) || !Number.isFinite(lon) || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") || !/^\d{1,4}$/.test(time ?? "")) return [];
    const hhmm = time.padStart(4,"0");
    const iso = date + "T" + hhmm.slice(0,2) + ":" + hhmm.slice(2) + ":00Z";
    if (Number.isNaN(Date.parse(iso))) return [];
    return [{lat,lon,observedAt:iso,confidence,frp:frp && Number.isFinite(Number(frp)) ? Number(frp) : null}];
  }).sort((a,b) => b.observedAt.localeCompare(a.observedAt));
}

export async function hotspots() {
  const secret = encodeURIComponent(credential("NASA_FIRMS_MAP_KEY"));
  async function read(satellite:"20"|"21",days:1|2=1){
    const response=await upstream("https://firms.modaps.eosdis.nasa.gov/api/area/csv/"+secret+"/VIIRS_NOAA"+satellite+"_NRT/67,6,98,38/"+days,cached(600));
    return {
      observations:parseFirms(await response.text()).filter(({lon,lat})=>inIndia(lon,lat)),
      source:"NASA FIRMS · NOAA-"+satellite+" VIIRS",
      period:days===1?"Latest one-day product":"Latest two-day product · includes earlier observations",
    };
  }
  const primary=await read("20").catch(()=>null);
  if(primary?.observations.length)return primary;
  const secondary=await read("21").catch(()=>null);
  if(secondary?.observations.length)return secondary;
  try{
    const recent=await read("20",2);
    return recent.observations.length?recent:primary??secondary??recent;
  }catch(error){
    if(primary||secondary)return (primary??secondary)!;
    throw error;
  }
}

export async function sentinel(point: Point) {
  const start = new Date(Date.now() - 30 * 86400000).toISOString();
  const base = " and ContentDate/Start gt " + start +
    " and OData.CSC.Intersects(area=geography'SRID=4326;POINT(" + point.lon + " " + point.lat + ")')";
  const schema = z.object({value:z.array(z.object({Id:z.string(),Name:z.string(),ContentDate:z.object({Start:z.string()})}))});
  return Promise.allSettled(["SENTINEL-1","SENTINEL-2"].map(async mission => {
    const url = new URL("https://catalogue.dataspace.copernicus.eu/odata/v1/Products");
    const productName = mission === "SENTINEL-2" ? " and contains(Name,'MSIL2A')" : " and contains(Name,'GRD')";
    url.search = new URLSearchParams({$filter:"Collection/Name eq '" + mission + "'" + base + productName,$orderby:"ContentDate/Start desc",$top:"4",$select:"Id,Name,ContentDate"}).toString();
    const data = schema.parse(await (await upstream(url.href,cached(1800))).json());
    return {mission,products:data.value.map(row => ({id:row.Id,name:row.Name,observedAt:row.ContentDate.Start}))};
  })).then(results => results.map((r,i) => r.status === "fulfilled" ? r.value : {mission:"SENTINEL-" + (i+1),products:null}));
}

export async function localRisk(point: Point) {
  const [fires, current] = await Promise.all([hotspots(),weather(point)]);
  const cutoff=Date.now()-24*60*60*1000;
  const within = fires.observations.filter(fire => Date.parse(fire.observedAt)>=cutoff && distanceKm(point,fire)<=25);
  return { ...exposure(within.length,current.humidity,current.wind,current.rain), nearby:within.length, weather:current, newestDetection:within[0]?.observedAt ?? null };
}

export async function road(a: Point, b: Point) {
  const base = new URL(credential("ROUTING_BASE_URL"));
  if (base.protocol !== "https:") throw new ProviderError("The routing provider needs an HTTPS endpoint.");
  const path = "route/v1/driving/" + a.lon + "," + a.lat + ";" + b.lon + "," + b.lat + "?overview=false&steps=false";
  const url = new URL(path,base.href.endsWith("/") ? base : base.href + "/");
  const data = z.object({routes:z.array(z.object({distance:z.number().nonnegative(),duration:z.number().nonnegative()}))}).parse(await (await upstream(url,cached(1800))).json());
  if (!data.routes.length) throw new ProviderError("No road route was found.",404);
  return {km:data.routes[0].distance/1000,minutes:data.routes[0].duration/60,source:"OSRM road network"};
}
