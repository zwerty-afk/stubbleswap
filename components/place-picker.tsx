"use client";
import {MapPin,Search,X} from "lucide-react";
import {useId,useRef,useState} from "react";
import {api,type Place} from "./net";
import {useLanguage} from "./language";

export function PlacePicker({onPick,selected}:{onPick:(place:Place|null)=>void;selected?:Place|null}) {
  const [query,setQuery]=useState("");
  const [status,setStatus]=useState("");
  const [results,setResults]=useState<Place[]>([]);
  const [busy,setBusy]=useState(false);
  const generation=useRef(0);
  const id=useId();
  const {t}=useLanguage();
  async function search() {
    const current=++generation.current;
    setBusy(true);setStatus("");setResults([]);
    try {
      const data=await api<Place[]>("/api/live/places?q="+encodeURIComponent(query.trim()));
      if(generation.current!==current) return;
      setResults(data);
      if(!data.length) setStatus(t("No locations found. Try your district or nearest city.","कोई जगह नहीं मिली। जिला या नज़दीकी शहर खोजें।","ਕੋਈ ਥਾਂ ਨਹੀਂ ਮਿਲੀ। ਜ਼ਿਲ੍ਹਾ ਜਾਂ ਨੇੜਲਾ ਸ਼ਹਿਰ ਲੱਭੋ।"));
    } catch(error) {if(generation.current===current) setStatus((error as Error).message);}
    finally {if(generation.current===current) setBusy(false);}
  }
  return <div className="place-picker">
    <label htmlFor={id}>{t("Village, district or city","गाँव, जिला या शहर","ਪਿੰਡ, ਜ਼ਿਲ੍ਹਾ ਜਾਂ ਸ਼ਹਿਰ")}</label>
    {selected?<div className="selected-place"><MapPin size={17}/><span>{selected.label}</span><button type="button" className="icon-button" aria-label={t("Change location","जगह बदलें","ਥਾਂ ਬਦਲੋ")} onClick={()=>{onPick(null);setQuery("");setResults([]);}}><X size={17}/></button></div>:
    <div className="search-row"><input id={id} value={query} maxLength={100} placeholder={t("Search anywhere in India","भारत में कोई भी जगह खोजें","ਭਾਰਤ ਵਿੱਚ ਕੋਈ ਵੀ ਥਾਂ ਲੱਭੋ")} onChange={e=>{generation.current++;setBusy(false);setStatus("");setResults([]);setQuery(e.target.value);}} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(query.trim().length>=2&&!busy) void search();}}}/>
    <button type="button" className="button button-dark" aria-label={t("Search locations","जगह खोजें","ਥਾਂ ਲੱਭੋ")} disabled={busy||query.trim().length<2} onClick={()=>void search()}><Search size={18}/></button></div>}
    {busy&&<p className="muted" role="status">{t("Searching…","खोज जारी है…","ਖੋਜ ਜਾਰੀ ਹੈ…")}</p>}
    {status&&<p className="muted" role="status">{status}</p>}
    {!!results.length&&<ul className="place-results">{results.map(place=><li key={place.id}><button type="button" onClick={()=>{onPick(place);setResults([]);setStatus("");}}><MapPin size={16}/>{place.label}</button></li>)}</ul>}
  </div>;
}
