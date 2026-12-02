"use client";
import {useState} from "react";
import {Pooling} from "./pooling";
import {Route,MapPin} from "lucide-react";
import {distanceKm,type Point} from "@/lib/domain";
import type {Row} from "@/lib/workspace";
import {api,post,rupees,stamp} from "./net";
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
  const {t}=useLanguage();
  type Signals={id:string;days:number|null;loss:number|null;nearby:number|null;newest:string|null;rain:number|null;rainFrom:string|null;rainTo:string|null;source:string|null};
  const [insights,setInsights]=useState<{requirement:string;signals:Signals[]}|null>(null);
  const [sort,setSort]=useState("distance");
  const [checking,setChecking]=useState(false),[signalError,setSignalError]=useState("");
  const active=requirements.filter(row=>String(row.deadline)>=today());
  const [selected,setSelected]=useState("");
  const requirement=active.find(row=>row.id===selected) ?? active[0];
  const matches=requirement?supply.filter(r=>r.crop===requirement.crop&&Number(r.tonnes)<=Number(requirement.tonnes)&&Number(r.moisture)<=Number(requirement.max_moisture)).map(r=>({r,km:distanceKm(point(r),point(requirement))})).filter(({km})=>km<=Number(requirement.radius_km)+1).sort((a,b)=>a.km-b.km):[];
  const activeSignals=insights?.requirement===requirement?.id?insights?.signals:undefined;
  const byId=new Map(activeSignals?.map(signal=>[signal.id,signal]));
  const ordered=[...matches].sort((a,b)=>{
    const x=byId.get(a.r.id),y=byId.get(b.r.id);
    if(sort==="storage")return (x?.days??Infinity)-(y?.days??Infinity)||(y?.loss??-1)-(x?.loss??-1)||a.km-b.km;
    if(sort==="thermal")return (y?.nearby??-1)-(x?.nearby??-1)||a.km-b.km;
    return a.km-b.km;
  });
  async function loadSignals(){
    if(!requirement)return;
    setChecking(true);setSignalError("");
    try{
      const data=await post<{signals:Signals[]}>("/api/workspace/priority",{requirementId:requirement.id});
      setInsights({requirement:requirement.id,signals:data.signals});setSort("storage");
    }catch(error){setSignalError((error as Error).message);}
    finally{setChecking(false);}
  }
  return <section className="panel padded"><h2>Find residue</h2>{!requirement?<p className="muted">Publish a requirement to see matching farmer listings.</p>:<>
  <label className="form-stack">Procurement requirement<select value={requirement.id} onChange={e=>{setSelected(e.target.value);setSort("distance");setInsights(null);setSignalError("");}}>{active.map(r=><option key={r.id} value={r.id}>{String(r.name)}</option>)}</select></label>
  {matches.length>0&&<div className="priority-tools subpanel"><h3>{t("Collection priority","उठान की प्राथमिकता","ਚੁਕਾਈ ਦੀ ਤਰਜੀਹ")}</h3><button type="button" className="button button-white small" disabled={checking} onClick={()=>void loadSignals()}>{checking?t("Checking live conditions…","ताज़ा स्थिति देख रहे हैं…","ਤਾਜ਼ਾ ਹਾਲਾਤ ਵੇਖ ਰਹੇ ਹਾਂ…"):t("Check live conditions","ताज़ा स्थिति देखें","ਤਾਜ਼ਾ ਹਾਲਾਤ ਵੇਖੋ")}</button>
  {signalError&&<p role="alert">{signalError}</p>}
  {activeSignals&&<><label>{t("Sort lots","लॉट क्रम","ਲਾਟ ਕ੍ਰਮ")}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="storage">{t("Storage urgency","भंडारण की तात्कालिकता","ਸਟੋਰੇਜ ਦੀ ਤੁਰੰਤ ਲੋੜ")}</option><option value="thermal">{t("Nearby heat detections","आसपास के ताप संकेत","ਨੇੜਲੇ ਤਾਪ ਸੰਕੇਤ")}</option><option value="distance">{t("Nearest first","सबसे नज़दीक पहले","ਸਭ ਤੋਂ ਨੇੜੇ ਪਹਿਲਾਂ")}</option></select></label><p className="muted">{t("Heat detections describe the surrounding area. They cannot confirm a lot is burning. Storage urgency is an estimate.","ताप संकेत आसपास के क्षेत्र के हैं। इनसे किसी लॉट में आग की पुष्टि नहीं होती। भंडारण की तात्कालिकता एक अनुमान है।","ਤਾਪ ਸੰਕੇਤ ਨੇੜਲੇ ਇਲਾਕੇ ਦੇ ਹਨ। ਇਹ ਕਿਸੇ ਲਾਟ ਵਿੱਚ ਅੱਗ ਦੀ ਪੁਸ਼ਟੀ ਨਹੀਂ ਕਰਦੇ। ਸਟੋਰੇਜ ਦੀ ਤੁਰੰਤ ਲੋੜ ਅੰਦਾਜ਼ਾ ਹੈ।")}</p></>}
  </div>}
  {matches.length>0&&<Pooling requirement={requirement} rows={matches.map(m=>m.r)} onSave={onSave}/>}
  {matches.length?<div className="record-list">{ordered.slice(0,20).map(({r,km})=>{const signal=byId.get(r.id);return <article key={requirement.id+r.id} className="record"><strong>{String(r.crop)} · {String(r.tonnes)} t</strong><p>{String(r.place)} · {String(r.moisture)}% moisture · approx. {km.toFixed(1)} km straight-line</p>{activeSignals&&<div className="subpanel"><p>{signal?.days!=null?t("Estimated days to storage threshold","भंडारण सीमा तक अनुमानित दिन","ਸਟੋਰੇਜ ਹੱਦ ਤੱਕ ਅੰਦਾਜ਼ਨ ਦਿਨ")+": "+signal.days:t("Storage estimate unavailable","भंडारण अनुमान उपलब्ध नहीं","ਸਟੋਰੇਜ ਅੰਦਾਜ਼ਾ ਉਪਲਬਧ ਨਹੀਂ")}</p><p>{signal?.nearby!=null?`${signal.nearby} · ${t("heat detections within 25 km in the past 24 hours","पिछले 24 घंटों में 25 किमी के भीतर ताप संकेत","ਪਿਛਲੇ 24 ਘੰਟਿਆਂ ਵਿੱਚ 25 ਕਿਮੀ ਅੰਦਰ ਤਾਪ ਸੰਕੇਤ")}`:t("Heat detection data unavailable","ताप संकेत उपलब्ध नहीं","ਤਾਪ ਸੰਕੇਤ ਉਪਲਬਧ ਨਹੀਂ")}</p>{signal?.source&&<small>{signal.source}{signal.newest?" · "+stamp(signal.newest)+" IST":""}</small>}{signal?.rain!=null&&<p><small>OpenWeather · {signal.rain.toFixed(1)} mm · {signal.rainFrom&&stamp(signal.rainFrom)} – {signal.rainTo&&stamp(signal.rainTo)} IST</small></p>}</div>}<RouteQuote from={point(r)} to={point(requirement)} price={Number(requirement.price)}/><details><summary>Make an offer</summary><ActionForm small action="offer" fixed={{listing_id:r.id,requirement_id:requirement.id}} submit="Send offer" onSave={onSave}><NumberInput name="price" label="Offer price (₹ per tonne)" max={1000000} value={Number(requirement.price)}/><Text name="expires_at" type="datetime-local" label="Offer expires (India Standard Time)"/></ActionForm></details></article>;})}</div>:<p className="muted">There are no listings that match this requirement yet.</p>}
  </>}</section>;
}
