import { failure, ProviderError, upstream, credential } from "@/lib/provider";
import { hotspots, localRisk, location, road, searchPlaces, sentinel, weather } from "@/lib/live";

export async function GET(req: Request, ctx: {params:Promise<{feed:string}>}) {
  try {
    const {feed} = await ctx.params;
    const p = new URL(req.url).searchParams;
    if(feed==="spectral")return Response.json(await (await import("@/lib/satellite")).spectral(location(p)));
    if(feed==="rain"){
      const {lat,lon}=location(p);
      const url=new URL("https://api.openweathermap.org/data/2.5/forecast");
      url.search=new URLSearchParams({lat:String(lat),lon:String(lon),appid:credential("WEATHER_API_KEY"),cnt:"8"}).toString();
      const forecast=await (await upstream(url,{next:{revalidate:1800}})).json();
      if(!Array.isArray(forecast.list)||forecast.list.length!==8)throw new ProviderError("Rain forecast unavailable.",502);
      return Response.json({mm:forecast.list.reduce((sum:number,slot:{rain?:{"3h"?:number}})=>sum+(slot.rain?.["3h"]??0),0)});
    }
    if (feed === "hotspots") return Response.json(await hotspots());
    if (feed === "places") return Response.json(await searchPlaces(p.get("q") ?? ""));
    if (feed === "weather") return Response.json(await weather(location(p)));
    if (feed === "sentinel") return Response.json(await sentinel(location(p)));
    if (feed === "risk") return Response.json(await localRisk(location(p)));
    if (feed === "road") return Response.json(await road(location(p),location(p,"toLat","toLon")));
    throw new ProviderError("Unknown data feed.",404);
  } catch(error) { return failure(error); }
}
