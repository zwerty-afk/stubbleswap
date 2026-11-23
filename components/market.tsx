"use client";
import {useState} from "react";
import {Pooling} from "./pooling";
import {Route,MapPin} from "lucide-react";
import {distanceKm,type Point} from "@/lib/domain";
import type {Row} from "@/lib/workspace";
import {api,rupees} from "./net";
import {ActionForm,NumberInput,Text} from "./workspace-forms";
import {useLanguage} from "./language";

const point=(r:Row):Point=>({lat:Number(r.lat),lon:Number(r.lon)});
const today=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function RouteQuote({from,to,price}:{from:Point;to:Point;price:number}) {
  const {t}=useLanguage();
  const [km,setKm]=useState<number|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const [rate,setRate]=useState(""),[handling,setHandling]=useState("");
  async function check(){
    setBusy(true);setError("");
    try{const result=await api<{km:number}>("/api/live/road?"+new URLSearchParams({lat:String(from.lat),lon:String(from.lon),toLat:String(to.lat),toLon:String(to.lon)}));setKm(result.km);}
    catch(error){setError((error as Error).message);}
    finally{setBusy(false);}
  }
  return <div className="route-quote">{km===null?<button className="button button-white small" onClick={()=>void check()} disabled={busy}><Route size={16}/>{busy?t("Checking road route…","सड़क मार्ग जाँच रहे हैं…","ਸੜਕ ਰਸਤਾ ਜਾਂਚ ਰਹੇ ਹਾਂ…"):t("Check road distance","सड़क की दूरी देखें","ਸੜਕ ਦੀ ਦੂਰੀ ਵੇਖੋ")}</button>:<>
   <p><strong>{km.toFixed(1)} km</strong> · {t("Road estimate between listed locations","दर्ज जगहों के बीच अनुमानित सड़क दूरी","ਦਰਜ ਥਾਵਾਂ ਵਿਚਕਾਰ ਅੰਦਾਜ਼ਨ ਸੜਕ ਦੂਰੀ")}</p>
   <div className="form-grid"><label>{t("Haulage ₹/t/km","ढुलाई ₹/टन/किमी","ਢੁਆਈ ₹/ਟਨ/ਕਿਮੀ")}<input type="number" min={0} max={10000} step="any" value={rate} onChange={e=>setRate(e.target.value)}/></label><label>{t("Collection ₹/t","उठान ₹/टन","ਚੁਕਾਈ ₹/ਟਨ")}<input type="number" min={0} max={1000000} step="any" value={handling} onChange={e=>setHandling(e.target.value)}/></label></div>
   {rate!==""&&handling!==""&&Number(rate)>=0&&Number(handling)>=0&&<p>{t("Estimated net to seller","विक्रेता की अनुमानित शुद्ध कमाई","ਵਿਕਰੇਤਾ ਦੀ ਅੰਦਾਜ਼ਨ ਸ਼ੁੱਧ ਕਮਾਈ")} <strong>{rupees(price-km*Number(rate)-Number(handling))}/t</strong> · {t("Delivered cost if buyer pays collection","खरीदार उठान चुकाए तो पहुँची लागत","ਖਰੀਦਦਾਰ ਚੁਕਾਈ ਦੇਵੇ ਤਾਂ ਪਹੁੰਚ ਲਾਗਤ")} <strong>{rupees(price+km*Number(rate)+Number(handling))}/t</strong></p>}</>}{error&&<p className="alert" role="alert">{error}</p>}</div>;
}
export function FarmerMatches({fields,listings,requirements}:{fields:Row[];listings:Row[];requirements:Row[]}) {
  const {t}=useLanguage();
  const open=listings.filter(r=>r.state==="open");
  const [selected,setSelected]=useState("");
  const listing=open.find(r=>r.id===selected) ?? open[0];
  const field=listing?fields.find(r=>r.id===listing.field_id):undefined;
  const matches=field?requirements.filter(r=>r.crop===field.crop&&Number(r.tonnes)>=Number(listing.tonnes)&&Number(r.max_moisture)>=Number(listing.moisture)&&String(r.deadline)>=today()).map(r=>({r,distance:distanceKm(point(field),point(r))})).filter(({r,distance})=>distance<=Number(r.radius_km)).sort((a,b)=>a.distance-b.distance || Number(b.r.price)-Number(a.r.price)):[];

  return <section className="panel padded"><h2>{t("Find buyers","खरीदार खोजें","ਖਰੀਦਦਾਰ ਲੱਭੋ")}</h2>
  {!field?<p className="muted">{t("Post your residue to see demand that fits your crop and quantity.","अपनी फसल और मात्रा से मेल खाती माँग देखने के लिए अवशेष सूचीबद्ध करें।","ਫ਼ਸਲ ਅਤੇ ਮਾਤਰਾ ਨਾਲ ਮਿਲਦੀ ਮੰਗ ਵੇਖਣ ਲਈ ਰਹਿੰਦ-ਖੂੰਹਦ ਸੂਚੀਬੱਧ ਕਰੋ।")}</p>:<>
  <label className="form-stack">{t("Your residue listing","आपकी अवशेष सूची","ਤੁਹਾਡੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਸੂਚੀ")}<select value={listing.id} onChange={e=>setSelected(e.target.value)}>{open.map(r=><option key={r.id} value={r.id}>{String(fields.find(f=>f.id===r.field_id)?.name ?? "Field")} · {String(r.tonnes)} t</option>)}</select></label>
  {matches.length?<div className="record-list">{matches.slice(0,20).map(({r,distance})=><article key={r.id} className="record"><strong>{String(r.name)}</strong><p><MapPin size={15}/> {String(r.place)} · {distance.toFixed(1)} km {t("straight-line","सीधी दूरी","ਸਿੱਧੀ ਦੂਰੀ")}</p><p>{rupees(Number(r.price))}/t · {String(r.tonnes)} t · {t("Until","तक","ਤੱਕ")} {String(r.deadline)}</p><RouteQuote from={point(field)} to={point(r)} price={Number(r.price)}/></article>)}</div>:<p className="muted">{t("No matching demand has been posted yet.","अभी मेल खाती माँग दर्ज नहीं हुई।","ਹਾਲੇ ਮਿਲਦੀ ਮੰਗ ਦਰਜ ਨਹੀਂ ਹੋਈ।")}</p>}
  </>}</section>;
}

export function BuyerMatches({requirements,supply,onSave}:{requirements:Row[];supply:Row[];onSave:(result:unknown)=>void}) {
  const active=requirements.filter(row=>String(row.deadline)>=today());
  const [selected,setSelected]=useState("");
  const requirement=active.find(row=>row.id===selected) ?? active[0];
  const matches=requirement?supply.filter(r=>r.crop===requirement.crop&&Number(r.tonnes)<=Number(requirement.tonnes)&&Number(r.moisture)<=Number(requirement.max_moisture)).map(r=>({r,km:distanceKm(point(r),point(requirement))})).filter(({km})=>km<=Number(requirement.radius_km)+1).sort((a,b)=>a.km-b.km):[];
  return <section className="panel padded"><h2>Find residue</h2>{!requirement?<p className="muted">Publish a requirement to see matching farmer listings.</p>:<>
  <label className="form-stack">Procurement requirement<select value={requirement.id} onChange={e=>setSelected(e.target.value)}>{active.map(r=><option key={r.id} value={r.id}>{String(r.name)}</option>)}</select></label>
  {matches.length>0&&<Pooling requirement={requirement} rows={matches.map(m=>m.r)} onSave={onSave}/>}
  {matches.length?<div className="record-list">{matches.slice(0,20).map(({r,km})=><article key={requirement.id+r.id} className="record"><strong>{String(r.crop)} · {String(r.tonnes)} t</strong><p>{String(r.place)} · {String(r.moisture)}% moisture · approx. {km.toFixed(1)} km straight-line</p><RouteQuote from={point(r)} to={point(requirement)} price={Number(requirement.price)}/><details><summary>Make an offer</summary><ActionForm small action="offer" fixed={{listing_id:r.id,requirement_id:requirement.id}} submit="Send offer" onSave={onSave}><NumberInput name="price" label="Offer price (₹ per tonne)" max={1000000} value={Number(requirement.price)}/><Text name="expires_at" type="datetime-local" label="Offer expires (India Standard Time)"/></ActionForm></details></article>)}</div>:<p className="muted">There are no listings that match this requirement yet.</p>}
  </>}</section>;
}
