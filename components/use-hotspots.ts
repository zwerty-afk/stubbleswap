"use client";
import {useEffect,useState} from "react";
import type {Hotspot} from "@/lib/live";
import {api} from "./net";

const period = 10*60*1000;
type Feed={observations:Hotspot[];source:string;period:string};
export function useHotspots() {
  const [feed,setFeed]=useState<Feed|null>(null);
  const [error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let running=true;
    let controller:AbortController|undefined;
    async function load() {
      controller?.abort();
      controller=new AbortController();
      try {
        const next=await api<Feed>("/api/live/hotspots",{signal:controller.signal});
        if(running) {setFeed(next);setError("");}
      } catch(err) {if(running && (err as Error).name!=="AbortError") setError((err as Error).message);}
    }
    void load();
    const timer=setInterval(()=>{if(document.visibilityState==="visible") void load();},period);
    return ()=>{running=false;clearInterval(timer);controller?.abort();};
  },[refresh]);
  return {feed,error,reload:()=>setRefresh(n=>n+1)};
}
