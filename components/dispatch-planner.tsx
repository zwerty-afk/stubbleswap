"use client";
import {useState,type FormEvent} from 'react';
import Link from 'next/link';
import {api} from './net';
import {dispatchPlan,type DispatchLot} from '@/lib/dispatch';
type Forecast={mm:number;source:string;fetchedAt:string;from:string;to:string};
export function DispatchPlanner(){
  const [lots,setLots]=useState<DispatchLot[]>([{name:'',tonnes:0,moisture:0,age:0,covered:false}]);
  const [lat,setLat]=useState(''),[lon,setLon]=useState(''),[capacity,setCapacity]=useState(0);
  const [forecast,setForecast]=useState<Forecast|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[sample,setSample]=useState(false);
  const [loadedLocation,setLoadedLocation]=useState('');
  const valid=lots.every(l=>l.name.trim()&&l.tonnes>0&&l.moisture>=0&&l.moisture<=100&&l.age>=0)&&capacity>0;
  const fresh=forecast&&loadedLocation===lat+','+lon;
  const plan=fresh&&valid?dispatchPlan(lots,capacity,forecast.mm):null;
  function update(index:number,patch:Partial<DispatchLot>){setLots(current=>current.map((l,i)=>i===index?{...l,...patch}:l));}
  async function load(event:FormEvent){event.preventDefault();setBusy(true);setError('');setForecast(null);try{const result=await api<Forecast>('/api/live/rain?lat='+encodeURIComponent(lat)+'&lon='+encodeURIComponent(lon));setForecast(result);setLoadedLocation(lat+','+lon);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  return <section id="collection-priority" className="panel padded innovation-panel">
    <div className="section-eyebrow">Weather and collection</div><h2>Collect the vulnerable lots first</h2>
    <p className="muted">One truck, several stored lots. Combine a live rain forecast with storage age, moisture and cover to decide what to collect and what still needs attention.</p>
    <button className="button button-white small" type="button" onClick={()=>{setLots([{name:'Open wet stack',tonnes:5,moisture:28,age:18,covered:false},{name:'Covered dry stack',tonnes:6,moisture:12,age:3,covered:true},{name:'Open older stack',tonnes:4,moisture:18,age:12,covered:false}]);setCapacity(8);setLat('19.99');setLon('73.78');setForecast(null);setSample(true);}}>Load labelled example</button>
    {sample&&<p className="muted">Example lots and Nashik coordinates. The forecast is fetched from OpenWeather; lot details are editable sample inputs.</p>}
    <form className="form-stack" onSubmit={load}><div className="form-grid">
      <label>Latitude in India<input required type="number" step="any" min="6" max="38" value={lat} onChange={e=>setLat(e.target.value)}/></label>
      <label>Longitude in India<input required type="number" step="any" min="67" max="98" value={lon} onChange={e=>setLon(e.target.value)}/></label>
    </div><button className="button button-dark" disabled={busy}>{busy?'Checking forecast…':'Fetch live rain forecast'}</button>{plan&&<a className="button button-white" href="#collection-order">Show collection order</a>}</form>
    {error&&<p role="alert" className="alert">{error}</p>}
    <label>Truck capacity (tonnes)<input type="number" min="0" max="1000" step=".1" value={capacity||''} onChange={e=>setCapacity(Math.max(0,Math.min(1000,e.target.valueAsNumber||0)))}/></label>
    <div className="innovation-stack">{lots.map((lot,index)=><div className="subpanel" key={index}><h3>Lot {index+1}</h3><div className="form-grid">
      <label>Lot name<input value={lot.name} maxLength={80} onChange={e=>update(index,{name:e.target.value})}/></label>
      {([['tonnes','Quantity (tonnes)',1000],['moisture','Starting moisture (%)',100],['age','Days in storage',365]] as const).map(([key,label,max])=><label key={key}>{label}<input type="number" min="0" max={max} step=".1" value={lot[key]||''} onChange={e=>update(index,{[key]:Math.min(max,Math.max(0,e.target.valueAsNumber||0))})}/></label>)}
      <label>Storage<select value={lot.covered?'covered':'open'} onChange={e=>update(index,{covered:e.target.value==='covered'})}><option value="open">Open</option><option value="covered">Covered</option></select></label>
    </div>{lots.length>1&&<button type="button" className="button button-white small" onClick={()=>setLots(lots.filter((_,i)=>i!==index))}>Remove lot {index+1}</button>}</div>)}</div>
    <button className="button button-white" type="button" disabled={lots.length>=6} onClick={()=>setLots([...lots,{name:'',tonnes:0,moisture:0,age:0,covered:false}])}>Add a lot</button>
    {fresh&&<p>OpenWeather forecast: <strong>{forecast.mm.toFixed(1)} mm</strong> between {new Date(forecast.from).toLocaleString('en-IN')} and {new Date(forecast.to).toLocaleString('en-IN')}. Retrieved {new Date(forecast.fetchedAt).toLocaleString('en-IN')}.</p>}
    {forecast&&!fresh&&<p role="status">Location changed. Fetch its forecast to update the plan.</p>}
    {plan&&<div id="collection-order" aria-live="polite"><h3>Collection order</h3><label>Adjust truck capacity (tonnes)<input type="number" min="0" max="1000" step=".1" value={capacity||''} onChange={e=>setCapacity(Math.max(0,Math.min(1000,e.target.valueAsNumber||0)))}/></label><p><strong>{plan.reduce((s,l)=>s+l.collect,0).toFixed(1)} t allocated · {plan.reduce((s,l)=>s+l.left,0).toFixed(1)} t remaining</strong></p>
      {plan.map((lot,i)=><div className="subpanel" key={lot.index}><h3>{i+1}. {lot.name}</h3><p>Collect {lot.collect.toFixed(1)} t · {lot.left.toFixed(1)} t left</p><p>{lot.reason}</p>{lot.coverTonight&&<p><strong>Cover this stack before the forecast rain.</strong></p>}{lot.remaining===0&&<p>Planning threshold reached. Inspect quality and arrange collection promptly.</p>}</div>)}
      <details><summary>How this plan is calculated</summary><p>Earliest estimated threshold first, then estimated loss. Uses the existing lot-clock rule with a 10% modelled deterioration threshold, daily loss from moisture and cover, and forecast rain exposure. This is an experimental rule, not a trained or field-validated spoilage model. Allocations assume divisible lots at one collection location. No truck is booked.</p></details>
      <button className="button button-white" type="button" onClick={()=>{const csv='Priority,Lot,Collect tonnes,Remaining tonnes,Days to threshold\n'+plan.map((l,i)=>[i+1,'"'+l.name.replaceAll('"','""')+'"',l.collect,l.left,l.remaining].join(',')).join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download='stubbleswap-collection-plan.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Download collection plan</button>
    </div>}
    <p className="muted">Need help interpreting your farm records? <Link href="/workspace?assistant=1">Open the Gemini assistant</Link>.</p>
  </section>;
}
