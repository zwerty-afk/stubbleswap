"use client";
import {useState,useEffect} from "react";
import {lotClock,type Lot} from "@/lib/lots";
import {api} from "./net";
import type {Row} from "@/lib/workspace";
export function LotClock({listing,field}:{listing:Row;field:Row}){
  const [rain,setRain]=useState<number|null>(null),[failed,setFailed]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    setRain(null);setFailed(false);
    api<{mm:number}>("/api/live/rain?lat="+field.lat+"&lon="+field.lon,{signal:c.signal}).then(r=>setRain(r.mm)).catch(()=>{if(!c.signal.aborted)setFailed(true);});
    return ()=>c.abort();
  },[field.lat,field.lon]);
  if(!listing.stored_since||!listing.storage_cover)return <p>Storage details unavailable for this lot.</p>;
  if(rain===null)return <p>{failed?"Rain forecast unavailable.":"Checking the rain forecast…"}</p>;
  const clock=lotClock({...listing,moisture:Number(listing.moisture)} as Lot,rain);
  if(!clock)return null;
  return <aside className="subpanel"><strong>Suggested sell-by date · {clock.deadline}</strong><p>{clock.coverTonight?"Cover your stack before the rain. ":""}Next 24 hours: {rain.toFixed(1)} mm forecast.</p><details><summary>How this estimate works</summary><p>Experimental planning estimate. The date marks a modelled 10% loss in value. Estimated loss today is {clock.lossPercent.toFixed(1)}%. Actual quality and prices require inspection and a buyer quote.</p></details></aside>;
}
