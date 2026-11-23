"use client";
import {useState} from "react";
import {api,stamp,type Place} from "./net";
export function Spectral({place}:{place:Place}){
 const [result,setResult]=useState(""),[busy,setBusy]=useState(false);
 async function read(){
   setBusy(true);
   try{const r=await api<{date:string;ndvi:number;nbr:number}>("/api/live/spectral?lat="+place.lat+"&lon="+place.lon);setResult(stamp(r.date)+" IST · Vegetation index (NDVI) "+r.ndvi.toFixed(2)+" · Burn ratio (NBR) "+r.nbr.toFixed(2));}
   catch(e){setResult((e as Error).message);}finally{setBusy(false);}
 }
 return <section className="panel padded satellite-panel"><h2>Satellite reading at this point</h2><p>Read a cloud-screened Sentinel-2 land pixel. Field-wide estimates require a surveyed boundary and crop measurements.</p><button className="button button-white" disabled={busy} onClick={read}>{busy?"Reading satellite bands…":"Read satellite pixel"}</button><p role="status">{result}</p></section>;
}
