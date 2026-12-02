import {distanceKm} from "./domain";
import {lotClock} from "./lots";
import {hotspots} from "./live";
import {rainForecast} from "./forecast";
import type {Row} from "./workspace";

export async function buyerPriority(requirement:Row,supply:Row[]){
 const origin={lat:Number(requirement.lat),lon:Number(requirement.lon)};
 const candidates=supply.filter(lot=>lot.crop===requirement.crop&&Number(lot.tonnes)<=Number(requirement.tonnes)&&Number(lot.moisture)<=Number(requirement.max_moisture))
   .map(lot=>({lot,point:{lat:Number(lot.lat),lon:Number(lot.lon)}}))
   .map(item=>({...item,km:distanceKm(origin,item.point)}))
   .filter(item=>item.km<=Number(requirement.radius_km))
   .sort((a,b)=>a.km-b.km)
   .slice(0,20);
 const now=Date.now();
 const forecasts=new Map<string,ReturnType<typeof rainForecast>>();
 const fires=await hotspots().catch(()=>null);
 return Promise.all(candidates.map(async ({lot,point,km})=>{
   const cell={lat:Math.round(point.lat*10)/10,lon:Math.round(point.lon*10)/10};
   const key=cell.lat+","+cell.lon;
   if(!forecasts.has(key)&&forecasts.size<5)forecasts.set(key,rainForecast(cell));
   const rain=await forecasts.get(key)?.catch(()=>null);
   const hits=fires?.observations.filter(f=>Date.parse(f.observedAt)>=now-86400000&&Date.parse(f.observedAt)<=now&&distanceKm(point,f)<=25);
   const storageDate=typeof lot.stored_since==="string"?lot.stored_since:lot.stored_since instanceof Date?lot.stored_since.toISOString():"";
   const storage=rain?lotClock({id:lot.id,...point,tonnes:Number(lot.tonnes),moisture:Number(lot.moisture),stored_since:storageDate,storage_cover:String(lot.storage_cover)},rain.mm,now):null;
   return {id:lot.id,km,days:storage?.remaining??null,loss:storage?.lossPercent??null,rain:rain?.mm??null,rainFrom:rain?.from??null,rainTo:rain?.to??null,nearby:hits?.length??null,newest:hits?.reduce<string|null>((latest,f)=>latest===null||f.observedAt>latest?f.observedAt:latest,null)??null,source:fires?.source??null};
 }));
}
