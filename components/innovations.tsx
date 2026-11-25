"use client";
import {useState,type FormEvent} from "react";
import {Truck,ShieldCheck} from "lucide-react";
import {DispatchPlanner} from "./dispatch-planner";
import {rupees} from "./net";

const tonnes=(amount:number)=>amount.toLocaleString("en-IN",{maximumFractionDigits:2})+" t";
const pct=(amount:number)=>amount.toLocaleString("en-IN",{maximumFractionDigits:1})+"%";
async function commitment(text:string){
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,"0")).join("");
}
type Reading={gross:number;moisture:number;salt:string;hash:string};
type Party="farmer"|"buyer";

function BlindWeighIn(){
  const [readings,setReadings]=useState<Partial<Record<Party,Reading>>>({});
  const [revealed,setRevealed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function lock(event:FormEvent<HTMLFormElement>,party:Party){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const gross=Number(data.get("gross")),moisture=Number(data.get("moisture"));
    if(!(gross>0&&gross<=100&&moisture>=0&&moisture<=100))return;
    setBusy(true);setError("");
    try{
      const salt=crypto.randomUUID();
      const hash=await commitment(JSON.stringify([party,gross,moisture,salt]));
      setReadings(current=>({...current,[party]:{gross,moisture,salt,hash}}));
    }catch{setError("The browser could not lock the reading.");}
    finally{setBusy(false);}
  }
  const farmer=readings.farmer,buyer=readings.buyer;
  const dry=(reading:Reading)=>reading.gross*(1-reading.moisture/100);
  const gap=farmer&&buyer?Math.abs(dry(farmer)-dry(buyer)):0;
  const relativeGap=farmer&&buyer?gap/Math.max(dry(farmer),dry(buyer),0.001)*100:0;
  function exportReceipt(){
    const blob=new Blob([JSON.stringify({type:"StubbleSwap blind weigh-in",method:"SHA-256 of JSON array [party,gross,moisture,salt]",readings},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");link.href=url;link.download="stubbleswap-weigh-in.json";link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <section id="blind-weigh-in" className="panel padded innovation-panel">
    <div className="section-eyebrow"><ShieldCheck size={17}/> Quality and trust</div>
    <h2>Blind Weigh-In</h2>
    <p className="muted">Farmer and buyer lock their measurements before either is revealed. Compare the dry tonnes and flag a reweigh when the gap exceeds 3%.</p>
    <div className="innovation-inputs">
      {(["farmer","buyer"] as const).map(party=><div className="innovation-box" key={party}><h3>{party==="farmer"?"Farmer reading":"Buyer reading"}</h3>
        {readings[party]?<div role="status"><p>Reading locked</p><code title={readings[party]!.hash}>{readings[party]!.hash.slice(0,18)}…</code>
        {revealed&&<p>{tonnes(dry(readings[party]!))} dry matter · {pct(readings[party]!.moisture)} moisture</p>}</div>:
        <form className="form-stack" onSubmit={event=>void lock(event,party)}>
          <label>Gross weight (tonnes)<input name="gross" type="number" required min=".01" max="100" step=".01" defaultValue={party==="farmer"?8:7.9}/></label>
          <label>Moisture (%)<input name="moisture" type="number" required min="0" max="100" step=".1" defaultValue={party==="farmer"?14:15.5}/></label>
          <button className="button button-dark small" disabled={busy}>Lock {party} reading</button>
        </form>}
      </div>)}
    </div>
    {error&&<p role="alert">{error}</p>}
    <div className="row-actions">
      <button className="button button-dark" disabled={!farmer||!buyer||revealed} onClick={()=>setRevealed(true)}>Reveal both readings</button>
      {revealed&&<button className="button button-white" onClick={exportReceipt}>Download hash receipt</button>}
      {(farmer||buyer)&&<button className="button button-white" disabled={busy} onClick={()=>{setReadings({});setRevealed(false);setError("");}}>Start again</button>}
    </div>
    {revealed&&<p className="innovation-result" role="status"><strong>{relativeGap>3?"Reweigh recommended":"Within the demo tolerance"}</strong><br/>{tonnes(gap)} difference in dry matter ({pct(relativeGap)}).</p>}
    <p className="muted innovation-note">This single-browser demo checks commitment integrity. Actual readings still need a scale and moisture meter.</p>
  </section>;
}

const scenarioFields=[
  ["load","Stranded residue (tonnes)",8],["hours","Hours before collection cutoff",12],
  ["rate","Haulage (₹ per tonne-km)",8],["handling","Handling (₹ per tonne)",180],
] as const;
const routeFields=[
  ["distance","Road distance (km)"],["ready","Earliest collection (hours)"],["capacity","Spare capacity (tonnes)"],["price","Replacement offer (₹/tonne)"],
] as const;
const initialRoutes=[
  {distance:18,ready:5,capacity:5,price:2150},
  {distance:32,ready:9,capacity:8,price:2250},
];

function PickupRescue(){
  const [scenario,setScenario]=useState({load:8,hours:12,rate:8,handling:180});
  const [routes,setRoutes]=useState(initialRoutes);
  const candidates=routes.map((route,index)=>({...route,index,net:route.price-route.distance*scenario.rate-scenario.handling}));
  let remaining=scenario.load;
  const allocation=candidates.filter(route=>route.ready<=scenario.hours&&route.net>0)
    .sort((a,b)=>b.net-a.net||a.ready-b.ready).flatMap(route=>{
      const amount=Math.min(remaining,route.capacity);
      remaining=Math.max(0,remaining-amount);
      return amount>0?[{...route,amount}]:[];
    });
  const proceeds=allocation.reduce((total,route)=>total+route.amount*route.net,0);
  const bounded=(value:number,max:number)=>Math.min(max,Math.max(0,Number.isFinite(value)?value:0));
  return <section id="pickup-rescue" className="panel padded innovation-panel">
    <div className="section-eyebrow"><Truck size={17}/> Collection planning</div>
    <h2>Pickup Rescue Drill</h2>
    <p className="muted">A truck cancels. Change the deadline, spare capacity, and offers to see which backup pickups recover the most value before time runs out.</p>
    <div className="form-grid">{scenarioFields.map(([key,label])=><label key={key}>{label}<input type="number" min="0" max="100000" step=".01" value={scenario[key]} onChange={event=>setScenario({...scenario,[key]:bounded(event.target.valueAsNumber,100000)})}/></label>)}</div>
    <div className="innovation-inputs">{routes.map((route,index)=><div className="innovation-box" key={index}>
      <h3>Backup {index===0?"A":"B"}</h3>
      <div className="form-grid">{routeFields.map(([key,label])=><label key={key}>{label}<input type="number" min="0" max="100000" step=".01" value={route[key]} onChange={event=>{
        const value=bounded(event.target.valueAsNumber,100000);
        setRoutes(current=>current.map((item,i)=>i===index?{...item,[key]:value}:item));
      }}/></label>)}</div>
    </div>)}</div>
    <div className="innovation-result" aria-live="polite">
      <strong>{tonnes(scenario.load-remaining)} recoverable · {rupees(proceeds)} estimated net</strong>
      {allocation.map(route=><p key={route.index}>Backup {route.index===0?"A":"B"} · {tonnes(route.amount)} within {route.ready} hours · {rupees(route.net)}/t net</p>)}
      <p>{tonnes(remaining)} still needs collection.</p>
    </div>
    <p className="muted innovation-note">Editable sample scenario. Estimates use the distances and prices you enter. Confirm availability with the transporter before acting.</p>
  </section>;
}

export function Innovations(){
  return <div className="container page-space">
    <div className="page-heading"><div><div className="section-eyebrow">StubbleSwap innovation lab</div><h1>Plan collection and protect a residue sale</h1><p>Prioritise stored lots using a live forecast, test a pickup cancellation and compare disputed measurements.</p></div></div>
    <div className="innovation-stack"><DispatchPlanner/><PickupRescue/><BlindWeighIn/></div>
  </div>;
}
