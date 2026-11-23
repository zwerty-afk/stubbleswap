"use client";
import {useEffect,useState} from "react";
import {Activity,CloudSun,Flame,Layers3,MapPin,RefreshCw,Satellite,Wind} from "lucide-react";
import {Spectral} from "./spectral";
import {GeoMap} from "./geo-map";
import {PlacePicker} from "./place-picker";
import {useHotspots} from "./use-hotspots";
import {api,stamp,type Place} from "./net";
import {useLanguage} from "./language";
import type {localRisk,sentinel,weather} from "@/lib/live";

type Readings={
  risk:Awaited<ReturnType<typeof localRisk>>|null;
  weather:Awaited<ReturnType<typeof weather>>|null;
  satellite:Awaited<ReturnType<typeof sentinel>>|null;
};
export function Intelligence() {
  const {t}=useLanguage();
  const {feed,error,reload}=useHotspots();
  const [place,select]=useState<Place|null>(null);
  const [data,setData]=useState<Readings|null>(null);
  const [detailsRefresh,setDetailsRefresh]=useState(0);
  useEffect(()=>{
    if(!place) return;
    const controller=new AbortController();
    async function load() {
      const query="?lat="+place!.lat+"&lon="+place!.lon;
      const [risk,weather,satellite]=await Promise.allSettled([
        api<NonNullable<Readings["risk"]>>("/api/live/risk"+query,{signal:controller.signal}),
        api<NonNullable<Readings["weather"]>>("/api/live/weather"+query,{signal:controller.signal}),
        api<NonNullable<Readings["satellite"]>>("/api/live/sentinel"+query,{signal:controller.signal}),
      ]);
      if(!controller.signal.aborted) setData({risk:risk.status==="fulfilled"?risk.value:null,weather:weather.status==="fulfilled"?weather.value:null,satellite:satellite.status==="fulfilled"?satellite.value:null});
    }
    void load();
    const timer=setInterval(()=>{if(document.visibilityState==="visible") void load();},600000);
    return ()=>{clearInterval(timer);controller.abort();};
  },[place,detailsRefresh]);
  const pick=(chosen:Place|null)=>{setData(null);select(chosen);};
  const groups=Array.from(new Set(feed?.observations.map(item=>item.observedAt.slice(0,10)) ?? [])).map(date=>({date,count:feed!.observations.filter(item=>item.observedAt.startsWith(date)).length}));
  return <div className="container page-space"><div className="page-heading"><div><div className="section-eyebrow"><Satellite size={17}/> {t("National intelligence","राष्ट्रीय जानकारी","ਰਾਸ਼ਟਰੀ ਜਾਣਕਾਰੀ")}</div><h1>{t("Live field map","लाइव खेत नक्शा","ਲਾਈਵ ਖੇਤ ਨਕਸ਼ਾ")}</h1><p>{t("Find current weather and recent satellite observations near your village.","अपने गाँव के आसपास का मौसम और उपग्रह जानकारी देखें।","ਆਪਣੇ ਪਿੰਡ ਨੇੜੇ ਦਾ ਮੌਸਮ ਅਤੇ ਸੈਟੇਲਾਈਟ ਜਾਣਕਾਰੀ ਵੇਖੋ।")}</p></div><button className="button button-white" onClick={()=>{reload();setDetailsRefresh(value=>value+1);}}><RefreshCw size={16}/>{t("Refresh","रीफ़्रेश करें","ਰੀਫ੍ਰੈਸ਼ ਕਰੋ")}</button></div>
  <div className="intel-grid"><section className="panel map-panel"><div className="panel-top"><div className="inline-title"><Layers3 size={20}/> <strong>{t("Thermal detections","ताप संकेत","ਤਾਪ ਸੰਕੇਤ")}</strong></div><span className={feed&&!error?"pill green":"pill"}>{feed&&!error?t("Near real time","लगभग रियल टाइम","ਲਗਭਗ ਰੀਅਲ ਟਾਈਮ"):error?t("Feed unavailable","फ़ीड उपलब्ध नहीं","ਫੀਡ ਉਪਲਬਧ ਨਹੀਂ"):t("Connecting","कनेक्ट हो रहा है","ਜੁੜ ਰਿਹਾ ਹੈ")}</span></div>
  <GeoMap key={detailsRefresh} observations={feed?.observations ?? []} point={place ?? undefined} onPick={({lat,lon})=>pick({id:lat+","+lon,lat,lon,label:lat.toFixed(3)+"°, "+lon.toFixed(3)+"°"})}/>
  <div className="map-note"><span className="legend-dot"/> <span>{t("VIIRS thermal detections can come from vegetation fires or other heat sources.","VIIRS के ताप संकेत वनस्पति की आग या दूसरे गर्म स्रोतों से आ सकते हैं।","VIIRS ਦੇ ਤਾਪ ਸੰਕੇਤ ਬਨਸਪਤੀ ਦੀ ਅੱਗ ਜਾਂ ਹੋਰ ਗਰਮੀ ਦੇ ਸਰੋਤਾਂ ਤੋਂ ਆ ਸਕਦੇ ਹਨ।")}</span></div>
  {error&&<p className="alert" role="alert">{error}</p>}
  {feed&&!error&&feed.observations.length===0&&<p className="map-note">{t("No observations in the current feed. You can still select a location to check weather and satellite passes.","वर्तमान फ़ीड में कोई अवलोकन नहीं है। मौसम और उपग्रह की जानकारी देखने के लिए कोई स्थान चुनें।","ਮੌਜੂਦਾ ਫੀਡ ਵਿੱਚ ਕੋਈ ਨਿਰੀਖਣ ਨਹੀਂ ਹੈ। ਮੌਸਮ ਅਤੇ ਸੈਟੇਲਾਈਟ ਜਾਣਕਾਰੀ ਦੇਖਣ ਲਈ ਥਾਂ ਚੁਣੋ।")}</p>}
  </section>
  <aside className="intel-sidebar"><section className="panel padded"><div className="inline-title"><MapPin size={19}/><h2>{t("Find your area","अपना इलाका खोजें","ਆਪਣਾ ਇਲਾਕਾ ਲੱਭੋ")}</h2></div><PlacePicker selected={place} onPick={pick}/>
  {!place&&<p className="muted">{t("Search for a place or tap the map.","जगह खोजें या नक्शे पर टैप करें।","ਥਾਂ ਲੱਭੋ ਜਾਂ ਨਕਸ਼ੇ 'ਤੇ ਟੈਪ ਕਰੋ।")}</p>}
  {place&&!data&&<p role="status" className="muted">{t("Loading local readings…","स्थानीय डेटा लोड हो रहा है…","ਸਥਾਨਕ ਡਾਟਾ ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ…")}</p>}
  {data&&<div className="reading-list">
    <div className="reading"><CloudSun size={19}/><div><strong>{data.weather?Math.round(data.weather.temperature)+"°C · "+data.weather.conditions:t("Weather unavailable","मौसम उपलब्ध नहीं","ਮੌਸਮ ਉਪਲਬਧ ਨਹੀਂ")}</strong>{data.weather&&<small>OpenWeather · {stamp(data.weather.observedAt)} IST</small>}</div></div>
    {data.weather&&<div className="reading"><Wind size={19}/><div><strong>{data.weather.wind} m/s · {data.weather.humidity}% {t("humidity","नमी","ਨਮੀ")}</strong></div></div>}
    <div className="reading"><Activity size={19}/><div><strong>{data.risk?data.risk.score+"/100 · "+data.risk.band:t("Exposure score unavailable","जोखिम स्कोर उपलब्ध नहीं","ਜੋਖਮ ਸਕੋਰ ਉਪਲਬਧ ਨਹੀਂ")}</strong>{data.risk&&<small>{data.risk.nearby} detections within 25 km in the past 24 hours</small>}</div></div>
    {data.risk&&<details><summary>Why this score?</summary><dl className="metric-list">{Object.entries(data.risk.factors).map(([name,value])=><div key={name}><dt>{({nearbyThermalActivity:"Thermal activity",lowHumidity:"Low humidity",wind:"Wind",dryWeather:"Dry weather"} as Record<string,string>)[name]}</dt><dd>{Math.round(value)} points</dd></div>)}</dl><p className="muted">An indicative score from current weather and nearby observations. Crop and historical data are needed for a burning forecast.</p></details>}
  </div>}</section>
  <section className="panel padded"><div className="inline-title"><Flame size={19}/><h2>{t("Across India","पूरे भारत में","ਪੂਰੇ ਭਾਰਤ ਵਿੱਚ")}</h2></div><div className="stat-number">{feed?feed.observations.length.toLocaleString("en-IN"):"—"}</div><p className="muted">{feed?.period ?? t("Recent thermal detections","हाल के ताप संकेत","ਹਾਲੀਆ ਤਾਪ ਸੰਕੇਤ")}</p>
  {feed&&<small>{feed.source}</small>}{feed?.observations[0]&&<small className="map-timestamp">{t("Latest","नवीनतम","ਤਾਜ਼ਾ")} {stamp(feed.observations[0].observedAt)} IST</small>}{groups.length>0&&<div className="mini-bars">{groups.map(group=><div key={group.date}><span>{group.date} UTC</span><progress max={Math.max(...groups.map(item=>item.count))} value={group.count} aria-label={group.date+" detections"}/><strong>{group.count}</strong></div>)}</div>}</section>
  </aside></div>
  {place&&<Spectral key={place.id} place={place}/>}<section className="panel padded satellite-panel"><div className="inline-title"><Satellite size={20}/><h2>{t("Sentinel observations","सेंटिनल अवलोकन","ਸੈਂਟੀਨਲ ਨਿਰੀਖਣ")}</h2></div><p className="muted">{t("Copernicus catalogue records covering the selected point over the last 30 days.","चुनी जगह के लिए पिछले 30 दिनों के कोपरनिकस रिकॉर्ड।","ਚੁਣੀ ਥਾਂ ਲਈ ਪਿਛਲੇ 30 ਦਿਨਾਂ ਦੇ ਕੋਪਰਨਿਕਸ ਰਿਕਾਰਡ।")}</p>
  {!place?<p>{t("Choose a location to see satellite passes.","उपग्रह अवलोकन देखने के लिए जगह चुनें।","ਸੈਟੇਲਾਈਟ ਨਿਰੀਖਣ ਵੇਖਣ ਲਈ ਥਾਂ ਚੁਣੋ।")}</p>:!data?<p role="status">Loading observations…</p>:!data.satellite?<p role="status">The satellite catalogue is unavailable.</p>:<div className="two-up">{data.satellite.map(mission=><div key={mission.mission} className="subpanel"><h3>{mission.mission}</h3>{mission.products?.length?<ul className="scene-list">{mission.products.map(product=><li key={product.id}><time dateTime={product.observedAt}>{stamp(product.observedAt)} IST</time><small title={product.name}>{product.name}</small></li>)}</ul>:<p className="muted">{mission.products===null?"Catalogue feed unavailable.":"No matching catalogue records."}</p>}</div>)}</div>}
  </section></div>;
}
