"use client";
import {useEffect,useMemo,useState} from "react";
import {distanceKm} from "@/lib/domain";
import {lotClock,type Lot} from "@/lib/lots";
import type {Row} from "@/lib/workspace";
import {ActionForm,Text} from "./workspace-forms";
import {api,rupees} from "./net";

export function Pooling({rows,requirement,onSave}:{rows:Row[];requirement:Row;onSave:(result:unknown)=>void}){
 const [capacity,setCapacity]=useState(""),[rain,setRain]=useState<Record<string,number>>({});
 const locations=JSON.stringify([...new Set(rows.map(r=>String(r.lat)+","+String(r.lon)))].sort());
 useEffect(()=>{
   const c=new AbortController();const keys=JSON.parse(locations) as string[];
   async function load(){
     const forecasts:Record<string,number>={};
     for(let offset=0;offset<keys.length&&!c.signal.aborted;offset+=4){
       await Promise.all(keys.slice(offset,offset+4).map(async key=>{
         const [lat,lon]=key.split(",");
         try{forecasts[key]=(await api<{mm:number}>("/api/live/rain?lat="+lat+"&lon="+lon,{signal:c.signal})).mm;}catch{}
       }));
     }
     if(!c.signal.aborted)setRain(forecasts);
   }
   void load();return ()=>c.abort();
 },[locations]);
 const ranked=useMemo(()=>rows.map(r=>{
   const mm=rain[String(r.lat)+","+String(r.lon)];
   const clock=mm===undefined?null:lotClock({...r,moisture:Number(r.moisture)} as Lot,mm);
   return {r,clock};
 }).sort((a,b)=>(a.clock?.remaining??Infinity)-(b.clock?.remaining??Infinity)||Number(b.clock?.lossPercent??0)-Number(a.clock?.lossPercent??0)),[rows,rain]);
 const limit=Math.min(Number(capacity),Number(requirement.tonnes));
 let total=0;
 const group:Row[]=[];
 const location=(r:Row)=>({lat:Number(r.lat),lon:Number(r.lon)});
 for(const {r} of ranked){
   if(total+Number(r.tonnes)>limit||group.some(other=>distanceKm(location(r),location(other))>15))continue;
   total+=Number(r.tonnes);group.push(r);
 }
 const dry=group.reduce((sum,r)=>sum+Number(r.tonnes)*(1-Number(r.moisture)/100),0);
 const gross=total*Number(requirement.price);
 const offers=group.map(r=>({listing_id:r.id,price:dry?Math.round(gross*(1-Number(r.moisture)/100)/dry*100)/100:0}));
 return <div className="subpanel"><h3>Dispatch priority</h3><ol>{ranked.slice(0,5).map(({r,clock})=><li key={r.id}>{String(r.place)} · {String(r.tonnes)} t · {clock?"sell by "+clock.deadline:"timing unavailable"}</li>)}</ol>
 <label>Truck capacity (tonnes)<input type="number" min=".01" max="100" value={capacity} onChange={e=>setCapacity(e.target.value)}/></label>
 {Number(capacity)>0&&Number(capacity)<=100&&(group.length>=2&&dry>0?<><h3>Suggested shared load · {total.toFixed(2)} t</h3><p>Nearby lots within 15 km of each other. Each farmer’s share follows their dry-matter contribution.</p>{group.map((r,i)=><p key={r.id}>{String(r.place)} · {rupees(offers[i].price*Number(r.tonnes))} · {rupees(offers[i].price)}/t</p>)}<ActionForm action="pool" fixed={{requirement_id:requirement.id,offers}} submit="Send offers to these farmers" onSave={onSave}><Text name="expires_at" type="datetime-local" label="Offers expire (India Standard Time)"/></ActionForm></>:<p>No compatible shared load fits this capacity.</p>)}</div>;
}
