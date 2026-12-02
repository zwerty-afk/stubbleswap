"use client";

import Link from "next/link";
import {useCallback,useEffect,useRef,useState,type ReactNode} from "react";
import {createBrowserClient} from "@supabase/ssr";
import {BadgeCheck,Bell,Calculator,ClipboardList,HandCoins,LayoutGrid,LogOut,MapPinned,MessageCircle,Package,RefreshCw,Sprout,Truck,Wheat} from "lucide-react";
import type {Row,WorkspaceData} from "@/lib/workspace";
import {ActionForm,CropInput,NumberInput,Select,Text} from "./workspace-forms";
import {Saathi} from "./saathi";
import {LotClock} from "./lot-clock";
import {Payments} from "./payment";
import {BuyerMatches,FarmerMatches} from "./market";
import {api,post,rupees,stamp} from "./net";
import {useLanguage} from "./language";

const empty:Row[]=[];
const list=(records:WorkspaceData["records"],key:string)=>records[key] ?? empty;
const options=(records:Row[],names:(row:Row)=>string)=>records.map(row=>({value:row.id,label:names(row)}));
const state=(value:unknown)=>String(value).replaceAll("_"," ");
const short=(id:unknown)=>String(id).slice(0,8);

function Records({rows,none,children}:{rows:Row[];none:string;children:(row:Row)=>ReactNode}) {
  return rows.length?<div className="record-list">{rows.map(row=><article className="record" key={row.id}>{children(row)}</article>)}</div>:<p className="muted">{none}</p>;
}
function Status({value}:{value:unknown}) {
  const {t}=useLanguage();
  const labels:Record<string,[string,string,string]> = {
    open:["Open","खुला","ਖੁੱਲ੍ਹਾ"],accepted:["Accepted","स्वीकृत","ਮਨਜ਼ੂਰ"],declined:["Declined","अस्वीकृत","ਰੱਦ"],countered:["Countered","जवाबी प्रस्ताव","ਜਵਾਬੀ ਪੇਸ਼ਕਸ਼"],contracted:["Contracted","अनुबंधित","ਇਕਰਾਰ ਹੋਇਆ"],
    assigned:["Assigned","सौंपा गया","ਸੌਂਪਿਆ"],confirmed:["Confirmed","पुष्टि हुई","ਪੁਸ਼ਟੀ ਹੋਈ"],picked_up:["Picked up","उठान हो गया","ਚੁਕਾਈ ਹੋਈ"],delivered:["Delivered","पहुँचाया गया","ਪਹੁੰਚਾਇਆ"],
    expired:["Expired","समाप्त","ਮਿਆਦ ਪੁੱਗੀ"],verified:["Verified","सत्यापित","ਤਸਦੀਕਸ਼ੁਦਾ"],revoked:["Revoked","रद्द","ਰੱਦ"]
  };
  return <span className={["accepted","verified","delivered","confirmed"].includes(String(value))?"pill green":"pill"}>{labels[String(value)]?t(...labels[String(value)]):state(value)}</span>;
}

function Offers({rows,member,onSave}:{rows:Row[];member:WorkspaceData["member"];onSave:()=>void}) {
  const {t}=useLanguage();
  const [advice,setAdvice]=useState<Record<string,{action:string;reason:string;netPerTonne:number;target?:number;low?:number;high?:number}>>({});
  return <section className="panel padded"><h2>{t("Offers","भाव और प्रस्ताव","ਪੇਸ਼ਕਸ਼ਾਂ")}</h2>
  <Records rows={rows} none={t("New offers will appear here.","नए भाव यहाँ दिखेंगे।","ਨਵੀਆਂ ਪੇਸ਼ਕਸ਼ਾਂ ਇੱਥੇ ਦਿਖਣਗੀਆਂ।")}>{row=>{
    const expiry=Date.parse(String(row.expires_at));
    const expired=expiry<=Date.now();
    const recipient=row.proposed_by!==member.id;
    const report=advice[row.id];
    return <><div className="record-title"><strong>{rupees(Number(row.price))}/t</strong><Status value={row.state==="open"&&expired?"expired":row.state}/></div><p>{t("Listing","सूची","ਸੂਚੀ")} {short(row.listing_id)} · {t("Ends","तक","ਤੱਕ")} {stamp(String(row.expires_at))} IST</p>
    {row.state==="open"&&!expired&&recipient&&member.role!=="admin"&&<><div className="row-actions"><ActionForm action="accept" fixed={{id:row.id}} submit={t("Accept offer","भाव स्वीकार करें","ਪੇਸ਼ਕਸ਼ ਮਨਜ਼ੂਰ ਕਰੋ")} onSave={onSave} small/><ActionForm action="decline" fixed={{id:row.id}} submit={t("Decline","मना करें","ਇਨਕਾਰ ਕਰੋ")} onSave={onSave} small/></div>
    <details><summary>{t("Suggest a different price","दूसरा भाव सुझाएँ","ਵੱਖਰਾ ਭਾਅ ਸੁਝਾਓ")}</summary><ActionForm action="counter" fixed={{id:row.id}} submit={t("Send new price","नया भाव भेजें","ਨਵਾਂ ਭਾਅ ਭੇਜੋ")} onSave={onSave} small><NumberInput name="price" label={t("Your price (₹ per tonne)","अपना भाव (₹ प्रति टन)","ਤੁਹਾਡਾ ਭਾਅ (₹ ਪ੍ਰਤੀ ਟਨ)")} max={1000000}/></ActionForm></details></>}
    {member.role==="farmer"&&row.state==="open"&&!expired&&<details><summary>{t("Get price guidance","भाव पर सलाह लें","ਭਾਅ ਬਾਰੇ ਸਲਾਹ ਲਵੋ")}</summary><ActionForm action="advisor" fixed={{id:row.id}} submit={t("Review this offer","भाव की समीक्षा करें","ਪੇਸ਼ਕਸ਼ ਦੀ ਸਮੀਖਿਆ ਕਰੋ")} onSave={result=>setAdvice({...advice,[row.id]:result as typeof advice[string]})} reset={false} small><NumberInput name="cost" label={t("Total costs (₹ per tonne)","कुल खर्च (₹ प्रति टन)","ਕੁੱਲ ਖ਼ਰਚ (₹ ਪ੍ਰਤੀ ਟਨ)")} min={0} max={1000000}/></ActionForm>
    {report&&<div className="success" role="status"><strong>{report.action}</strong><p>{report.reason} {t("Estimated net","अनुमानित शुद्ध कमाई","ਅੰਦਾਜ਼ਨ ਸ਼ੁੱਧ ਕਮਾਈ")} {rupees(report.netPerTonne)}/t.</p>{report.target&&<p>Suggested negotiation price {rupees(report.target)}/t.</p>}{report.low!==undefined&&report.high!==undefined&&<p>Middle half of comparable recent prices {rupees(report.low)}–{rupees(report.high)}/t.</p>}</div>}</details>}
    </>;
  }}</Records></section>;
}
function Collections({rows,certificates,vehicles,role,onSave}:{rows:Row[];certificates:Row[];vehicles:Row[];role:string;onSave:()=>void}) {
  const {t}=useLanguage();
  return <section className="panel padded"><h2>{t("Pickups and deliveries","उठान और डिलीवरी","ਚੁਕਾਈ ਅਤੇ ਡਿਲੀਵਰੀ")}</h2>
  <Records rows={rows} none={t("Scheduled pickups will appear here.","तय उठान यहाँ दिखेंगे।","ਤੈਅ ਚੁਕਾਈ ਇੱਥੇ ਦਿਖੇਗੀ।")}>{row=>{
    const cert=certificates.find(c=>c.collection_id===row.id);
    return <><div className="record-title"><strong>{t("Pickup date","उठान की तारीख","ਚੁਕਾਈ ਦੀ ਤਾਰੀਖ")} {String(row.pickup_date)}</strong><Status value={row.state}/></div><p>{t("Contract","अनुबंध","ਇਕਰਾਰ")} {short(row.contract_id)}</p>
    {role==="logistics"&&row.state==="assigned"&&<><ActionForm action="collection" fixed={{id:row.id,state:"confirmed"}} submit="Confirm pickup" onSave={onSave} small><Select label="Vehicle" name="vehicle_id" options={options(vehicles,r=>String(r.registration)+" · "+String(r.capacity)+" t")}/></ActionForm><ActionForm action="collection" fixed={{id:row.id,state:"declined"}} submit="Decline assignment" onSave={onSave} small/></>}
    {role==="logistics"&&row.state==="confirmed"&&<ActionForm action="collection" fixed={{id:row.id,state:"picked_up"}} submit="Mark picked up" onSave={onSave} small/>}
    {role==="logistics"&&row.state==="picked_up"&&<ActionForm action="collection" fixed={{id:row.id,state:"delivered"}} submit="Confirm delivery" onSave={onSave} small><Text label="Delivery receipt or evidence reference" name="evidence" min={8} max={1000}/></ActionForm>}
    {role==="admin"&&row.evidence!=null&&<p className="evidence">Evidence reference {String(row.evidence)}</p>}
    {role==="admin"&&row.state==="delivered"&&row.evidence!=null&&!cert&&<ActionForm action="certify" fixed={{id:row.id,reviewed:true}} submit="Issue certificate" onSave={onSave} small><Text name="field_review_reference" label="Clean-field inspection evidence reference" min={8} max={500}/><label className="checkbox-row"><input type="checkbox" required/> I reviewed the delivery evidence</label></ActionForm>}
    </>;
  }}</Records></section>;
}
function Contracts({rows,providers,collections,role,onSave}:{rows:Row[];providers:Row[];collections:Row[];role:string;onSave:()=>void}) {
  const {t}=useLanguage();
  return <section className="panel padded"><h2>{t("Agreements","बिक्री के अनुबंध","ਵਿਕਰੀ ਦੇ ਇਕਰਾਰ")}</h2><Records rows={rows} none={t("Accepted offers become agreements here.","स्वीकृत प्रस्ताव यहाँ अनुबंध बन जाते हैं।","ਮਨਜ਼ੂਰ ਪੇਸ਼ਕਸ਼ਾਂ ਇੱਥੇ ਇਕਰਾਰ ਬਣਦੀਆਂ ਹਨ।")}>{row=>{
    const pickup=collections.find(item=>item.contract_id===row.id);
    return <><div className="record-title"><strong>{String(row.tonnes)} t · {rupees(Number(row.amount))}</strong><span className="pill">{short(row.id)}</span></div><p>{rupees(Number(row.price))}/t</p>
    {role==="buyer"&&(!pickup||pickup.state==="declined")&&<details><summary>Schedule pickup</summary>{providers.length?<ActionForm action="assign" fixed={{contract_id:row.id}} submit="Assign pickup" onSave={onSave} small><Select name="provider" label="Transport provider" options={options(providers,r=>String(r.name)+" · "+String(r.service_area)+" · "+String(r.capacity)+" t/vehicle")}/><Text name="pickup_date" type="date" label="Pickup date"/></ActionForm>:<p className="muted">No providers have registered vehicles yet.</p>}</details>}
    </>;
  }}</Records></section>;
}
function Certificates({rows,role,onSave}:{rows:Row[];role:string;onSave:()=>void}) {
  const {t}=useLanguage();
  return <section className="panel padded"><h2>{t("Clean Field Certificates","क्लीन फ़ील्ड प्रमाणपत्र","ਕਲੀਨ ਫੀਲਡ ਸਰਟੀਫਿਕੇਟ")}</h2><Records rows={rows} none={t("Certificates appear after delivery evidence is reviewed.","डिलीवरी के सबूत की समीक्षा के बाद प्रमाणपत्र यहाँ दिखेंगे।","ਡਿਲੀਵਰੀ ਦੇ ਸਬੂਤ ਦੀ ਸਮੀਖਿਆ ਮਗਰੋਂ ਸਰਟੀਫਿਕੇਟ ਇੱਥੇ ਦਿਖਣਗੇ।")}>{row=>{
    const active=row.status==="verified"&&Date.parse(String(row.expires_at))>Date.now();
    return <><div className="record-title"><strong>{String(row.locality)}</strong><Status value={active?"verified":row.status==="verified"?"expired":row.status}/></div><p className="certificate-id">{row.id}</p><div className="row-actions"><Link className="button button-white small" href={"/verify?id="+row.id}>{t("Check certificate","प्रमाणपत्र जाँचें","ਸਰਟੀਫਿਕੇਟ ਜਾਂਚੋ")}</Link>{active&&<a className="button button-white small" href={"/api/certificates/"+row.id+"/pdf"}>{t("Download PDF","पीडीएफ डाउनलोड","ਪੀਡੀਐਫ ਡਾਊਨਲੋਡ")}</a>}</div>
    {role==="admin"&&row.status==="verified"&&<details><summary>Revoke certificate</summary><ActionForm action="revoke" fixed={{id:row.id}} submit="Confirm revocation" onSave={onSave} small><label className="checkbox-row"><input type="checkbox" required/> Confirm the registry should mark this certificate revoked</label></ActionForm></details>}</>;
  }}</Records></section>;
}

export function Workspace({initial,showAssistant,assistantReady,demo}:{initial:WorkspaceData;showAssistant:boolean;assistantReady:boolean;demo:boolean}) {
  const [data,setData]=useState(initial);
  const [tab,setTab]=useState(showAssistant?"help":"overview");
  const [notice,setNotice]=useState(""),[error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const refreshing=useRef(false);
  const version=useRef(0);
  const {t}=useLanguage();
  const {member,records}=data;
  const {role}=member;
  const refresh=useCallback(async(force=false)=>{
    if(refreshing.current&&!force) return;
    refreshing.current=true;
    const current=++version.current;
    try {const next=await api<WorkspaceData>("/api/workspace/data",{cache:"no-store"});if(current===version.current){setData(next);setError("");}}
    catch(error){if(current===version.current)setError((error as Error).message);}
    finally{if(current===version.current) refreshing.current=false;}
  },[]);
  useEffect(()=>{
    let unsubscribe=()=>{};
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if(!demo&&url&&key) {
      const client=createBrowserClient(url,key);
      let updates=client.channel("workspace-"+initial.member.id);
      const publicTables=["fields","listings","requirements","bids","contracts","pledges","vehicles","collections","certificates","payments","notifications"];
      for(const table of publicTables) updates=updates.on("postgres_changes",{event:"*",schema:"public",table},()=>void refresh());
      updates.subscribe();
      unsubscribe=()=>{void client.removeChannel(updates);};
    }
    const timer=setInterval(()=>{if(document.visibilityState==="visible") void refresh();},20000);
    const onFocus=()=>void refresh();
    window.addEventListener("focus",onFocus);
    return()=>{unsubscribe();clearInterval(timer);window.removeEventListener("focus",onFocus);};
  },[demo,initial.member.id,refresh]);
  function saved(){setNotice(t("Saved.","सहेजा गया।","ਸੰਭਾਲਿਆ ਗਿਆ।"));void refresh(true);}
  function go(next:string){setTab(next);setNotice("");}
  async function signout(){setBusy(true);try{await post("/api/auth/signout",{});window.location.assign("/");}catch(error){setError((error as Error).message);setBusy(false);}}
  const fields=list(records,"fields"),listings=list(records,"listings"),requirements=list(records,"requirements"),bids=list(records,"bids"),contracts=list(records,"contracts"),pledges=list(records,"pledges"),collections=list(records,"collections"),certificates=list(records,"certificates"),vehicles=list(records,"vehicles"),providers=list(records,"providers");
  const notifications=list(records,"notifications");
  const unread=notifications.filter(row=>!row.seen_at).length;
  const tabs=[
    {key:"overview",title:t("Overview","सारांश","ਸੰਖੇਪ"),Icon:LayoutGrid,roles:["farmer","buyer","logistics","admin"]},
    {key:"fields",title:t("My fields","मेरे खेत","ਮੇਰੇ ਖੇਤ"),Icon:Wheat,roles:["farmer"]},
    {key:"market",title:role==="farmer"?t("Find buyers","खरीदार खोजें","ਖਰੀਦਦਾਰ ਲੱਭੋ"):"Marketplace",Icon:MapPinned,roles:["farmer","buyer"]},
    {key:"offers",title:t("Offers","प्रस्ताव","ਪੇਸ਼ਕਸ਼ਾਂ"),Icon:HandCoins,roles:["farmer","buyer","admin"]},
    {key:"pledges",title:t("Clean Field Pledge","स्वच्छ खेत का संकल्प","ਸਾਫ਼ ਖੇਤ ਦੀ ਸਹੁੰ"),Icon:Sprout,roles:["farmer","admin"]},
    {key:"collections",title:t("Pickups","उठान","ਚੁਕਾਈ"),Icon:Truck,roles:["farmer","buyer","logistics","admin"]},
    {key:"payments",title:t("Payments","भुगतान","ਭੁਗਤਾਨ"),Icon:HandCoins,roles:["farmer","buyer","admin"]},
    {key:"certificates",title:t("Certificates","प्रमाणपत्र","ਸਰਟੀਫਿਕੇਟ"),Icon:BadgeCheck,roles:["farmer","admin"]},
    {key:"vehicles",title:"Vehicles",Icon:Truck,roles:["logistics"]},
    {key:"audit",title:"Audit and members",Icon:ClipboardList,roles:["admin"]},
    {key:"notifications",title:t("Notifications","सूचनाएँ","ਸੂਚਨਾਵਾਂ")+(unread?" ("+unread+")":""),Icon:Bell,roles:["farmer","buyer","logistics","admin"]},
    {key:"help",title:t("AI assistant","एआई सहायक","ਏਆਈ ਸਹਾਇਕ"),Icon:MessageCircle,roles:["farmer","buyer","logistics","admin"]},
  ].filter(item=>item.roles.includes(role));
  const fieldOptions=options(fields,row=>String(row.name));
  const openOffers=bids.filter(row=>row.state==="open"&&Date.parse(String(row.expires_at))>Date.now());
  const activePickups=collections.filter(row=>row.state!=="delivered"&&row.state!=="declined");
  const roleName=role==="farmer"?t("Farmer workspace","किसान कार्यक्षेत्र","ਕਿਸਾਨ ਕਾਰਜ ਖੇਤਰ"):role==="buyer"?"Buyer workspace":role==="logistics"?"Transport workspace":"Administration";
  return <div className="container page-space workspace" data-role={role}><div className="page-heading"><div><div className="section-eyebrow"><Sprout size={17}/> {roleName}</div><h1>{t("Hello","नमस्ते","ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ")}, {member.name}</h1><p>{t("Manage your StubbleSwap activity here.","StubbleSwap की गतिविधि यहाँ देखें।","ਆਪਣੀ StubbleSwap ਗਤੀਵਿਧੀ ਇੱਥੇ ਵੇਖੋ।")}</p></div>
    <div className="row-actions"><button className="button button-white small" onClick={()=>void refresh(true)}><RefreshCw size={15}/>{t("Refresh","रीफ़्रेश करें","ਰੀਫ੍ਰੈਸ਼ ਕਰੋ")}</button><button className="button button-white small" disabled={busy} onClick={()=>void signout()}><LogOut size={15}/>{t("Sign out","साइन आउट","ਸਾਈਨ ਆਊਟ")}</button></div></div>
    <div className="workspace-grid"><aside className="workspace-nav"><nav aria-label="Workspace">{tabs.map(({key,title,Icon})=><button key={key} className={tab===key?"selected":""} aria-current={tab===key?"page":undefined} onClick={()=>go(key)}><Icon size={18}/>{title}</button>)}</nav><div className="workspace-tools"><Link href="/calculator"><Calculator size={17}/>{t("Earnings calculator","कमाई का हिसाब","ਕਮਾਈ ਕੈਲਕੂਲੇਟਰ")}</Link><Link href="/intelligence"><MapPinned size={17}/>{t("Live map","लाइव नक्शा","ਲਾਈਵ ਨਕਸ਼ਾ")}</Link></div></aside>
    <div className="workspace-content">
    {demo&&<p className="muted">Demo workspace with sample records and test payments. Hosted demo changes may reset when the server restarts.</p>}
    {notice&&<p className="success global-message" role="status">{notice}</p>}{error&&<p className="alert global-message" role="alert">{error}</p>}
    {tab==="overview"&&<><div className="panel padded today-panel">
      <h2>{t("What needs attention","किस पर ध्यान दें","ਕਿਸ ਵੱਲ ਧਿਆਨ ਦਿਓ")}</h2>
      <div className="row-actions">{role==="farmer"&&<button className="button button-dark" onClick={()=>go("fields")}>{t("Sell crop residue","फसल अवशेष बेचें","ਫ਼ਸਲ ਦੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਵੇਚੋ")}</button>}
      {role==="buyer"&&<button className="button button-dark" onClick={()=>go("market")}>{t("Find priority supply","प्राथमिकता वाली आपूर्ति देखें","ਤਰਜੀਹ ਵਾਲੀ ਸਪਲਾਈ ਵੇਖੋ")}</button>}
      {role==="logistics"&&<button className="button button-dark" onClick={()=>go("collections")}>{t("Review pickups","उठान देखें","ਚੁਕਾਈ ਵੇਖੋ")}</button>}
      <button className="button button-white" onClick={()=>go("help")}><MessageCircle size={18}/>{t("Ask Saathi","साथी से पूछें","ਸਾਥੀ ਨੂੰ ਪੁੱਛੋ")}</button></div>
    </div><div className="workspace-stats">
      {(role==="farmer"?[
        {label:t("My fields","मेरे खेत","ਮੇਰੇ ਖੇਤ"),count:fields.length,key:"fields",Icon:Wheat},
        {label:t("Open offers","खुले प्रस्ताव","ਖੁੱਲ੍ਹੀਆਂ ਪੇਸ਼ਕਸ਼ਾਂ"),count:openOffers.length,key:"offers",Icon:HandCoins},
        {label:t("Upcoming pickups","आने वाले उठान","ਆਉਣ ਵਾਲੀ ਚੁਕਾਈ"),count:activePickups.length,key:"collections",Icon:Truck},
      ]:role==="buyer"?[{label:"Requirements",count:requirements.length,key:"market",Icon:Package},{label:"Open offers",count:openOffers.length,key:"offers",Icon:HandCoins},{label:"Upcoming pickups",count:activePickups.length,key:"collections",Icon:Truck}]:role==="logistics"?[{label:"Vehicles",count:vehicles.length,key:"vehicles",Icon:Truck},{label:"Upcoming pickups",count:activePickups.length,key:"collections",Icon:ClipboardList},{label:"Completed deliveries",count:collections.filter(r=>r.state==="delivered").length,key:"collections",Icon:BadgeCheck}]:[{label:"Recent members",count:list(records,"profiles").length,key:"audit",Icon:Sprout},{label:"Recent pledges",count:pledges.length,key:"pledges",Icon:Wheat},{label:"Recent certificates",count:certificates.length,key:"certificates",Icon:BadgeCheck}]).map(({label,count,key,Icon})=><button key={label} className="panel stat-tile" onClick={()=>go(key)}><span className="tile-icon"><Icon size={20}/></span><strong>{count}</strong><span>{label}</span></button>)}
    </div><section className="panel padded workspace-start"><h2>{role==="farmer"?t("Start with your field","अपने खेत से शुरू करें","ਆਪਣੇ ਖੇਤ ਤੋਂ ਸ਼ੁਰੂ ਕਰੋ"):role==="buyer"?"Start with a requirement":role==="logistics"?"Register a vehicle":"Monitor what’s happening"}</h2>
    <p className="muted">{role==="farmer"?t("Add your crop and location, then post the residue you want to sell.","फसल और जगह जोड़ें, फिर बेचने वाले अवशेष की जानकारी डालें।","ਫ਼ਸਲ ਅਤੇ ਥਾਂ ਜੋੜੋ, ਫਿਰ ਵੇਚਣ ਵਾਲੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਦਰਜ ਕਰੋ।"):role==="buyer"?"Set the crop, quantity, price and collection radius you need.":role==="logistics"?"Add a vehicle to appear in the buyer directory.":"Review recent platform activity, collection evidence and certificate status."}</p>
    {role==="admin"?<Link className="button button-dark" href="/intelligence">Open national map</Link>:<button className="button button-dark" onClick={()=>go(role==="farmer"?"fields":role==="buyer"?"market":"vehicles")}>{role==="farmer"?t("Add a field","खेत जोड़ें","ਖੇਤ ਜੋੜੋ"):role==="buyer"?"Add a requirement":"Add a vehicle"}</button>}</section></>}

    {tab==="fields"&&role==="farmer"&&<><section className="panel padded"><h2>{t("Add a field","खेत जोड़ें","ਖੇਤ ਜੋੜੋ")}</h2>
      <ActionForm action="fields" place submit={t("Save field","खेत सहेजें","ਖੇਤ ਸੰਭਾਲੋ")} onSave={saved}><Text name="name" label={t("Field name","खेत का नाम","ਖੇਤ ਦਾ ਨਾਮ")}/><CropInput/><div className="form-grid"><NumberInput name="acres" label={t("Area (acres)","क्षेत्र (एकड़)","ਰਕਬਾ (ਏਕੜ)")}/><Text name="harvest_date" type="date" label={t("Harvest date","कटाई की तारीख","ਕਟਾਈ ਦੀ ਤਾਰੀਖ")}/></div></ActionForm>
    </section><section className="panel padded"><h2>{t("My fields","मेरे खेत","ਮੇਰੇ ਖੇਤ")}</h2><Records rows={fields} none={t("Your saved fields will appear here.","सहेजे हुए खेत यहाँ दिखेंगे।","ਸੰਭਾਲੇ ਖੇਤ ਇੱਥੇ ਦਿਖਣਗੇ।")}>{(row)=><><div className="record-title"><strong>{String(row.name)}</strong><span className="pill">{String(row.acres)} ac</span></div><p>{String(row.crop)} · {String(row.place)}</p>
      {listings.some(item=>item.field_id===row.id&&(item.state==="open"||item.state==="contracted"))?<div>{listings.filter(item=>item.field_id===row.id&&item.state==="open").map(item=><LotClock key={item.id} listing={item} field={row}/>)}<p className="muted">{t("Residue is listed for this field.","इस खेत का अवशेष सूची में है।","ਇਸ ਖੇਤ ਦੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਸੂਚੀ ਵਿੱਚ ਹੈ।")}</p></div>:<details><summary>{t("Post residue for sale","बेचने के लिए अवशेष जोड़ें","ਵੇਚਣ ਲਈ ਰਹਿੰਦ-ਖੂੰਹਦ ਪਾਓ")}</summary><ActionForm action="list" fixed={{field_id:row.id}} submit={t("Post residue","अवशेष सूचीबद्ध करें","ਰਹਿੰਦ-ਖੂੰਹਦ ਸੂਚੀਬੱਧ ਕਰੋ")} onSave={saved} small><Text name="stored_since" type="date" label={t("Stored since","भंडारण की तारीख","ਸਟੋਰੇਜ ਦੀ ਤਾਰੀਖ")}/><Select name="storage_cover" label={t("Stack storage","भंडारण","ਸਟੋਰੇਜ")} options={[{value:"covered",label:t("Covered","ढका हुआ","ਢੱਕਿਆ")},{value:"open",label:t("Open","खुला","ਖੁੱਲ੍ਹਾ")}]}/><NumberInput name="tonnes" label={t("Residue available (tonnes)","उपलब्ध अवशेष (टन)","ਉਪਲਬਧ ਰਹਿੰਦ-ਖੂੰਹਦ (ਟਨ)")}/><NumberInput name="moisture" min={0} max={100} label={t("Moisture (%)","नमी (%)","ਨਮੀ (%)")}/></ActionForm></details>}</>}</Records></section></>}

    {tab==="market"&&role==="farmer"&&<FarmerMatches fields={fields} listings={listings} requirements={requirements}/>}
    {tab==="market"&&role==="buyer"&&<><section className="panel padded"><h2>Publish a procurement requirement</h2>
    <ActionForm action="requirements" place submit="Publish requirement" onSave={saved}><Text name="name" label="Company or facility name" min={2}/><CropInput/><div className="form-grid"><NumberInput name="tonnes" label="Quantity needed (tonnes)"/><NumberInput name="max_moisture" label="Maximum moisture (%)" min={0} max={100}/><NumberInput name="radius_km" label="Collection radius (km)" max={2500}/><NumberInput name="price" label="Price (₹ per tonne)" max={1000000}/><Text name="deadline" type="date" label="Procurement deadline"/></div></ActionForm></section><BuyerMatches requirements={requirements} supply={list(records,"supply")} onSave={saved}/></>}
    {tab==="offers"&&<><Offers rows={bids} member={member} onSave={saved}/><Contracts rows={contracts} role={role} providers={providers} collections={collections} onSave={saved}/></>}
    {tab==="pledges"&&<section className="panel padded"><h2>{t("Clean Field Pledge","स्वच्छ खेत का संकल्प","ਸਾਫ਼ ਖੇਤ ਦੀ ਸਹੁੰ")}</h2>
    {role==="farmer"&&<><p className="muted">{t("Commit to making your residue available for collection.","अवशेष उठान के लिए उपलब्ध कराने का संकल्प लें।","ਰਹਿੰਦ-ਖੂੰਹਦ ਚੁਕਾਈ ਲਈ ਉਪਲਬਧ ਕਰਾਉਣ ਦਾ ਵਾਅਦਾ ਕਰੋ।")}</p>{fieldOptions.length?<ActionForm action="pledge" submit={t("Make a pledge","संकल्प लें","ਸਹੁੰ ਚੁੱਕੋ")} onSave={saved}><Select name="field_id" label={t("Field","खेत","ਖੇਤ")} options={fieldOptions}/><NumberInput name="tonnes" label={t("Residue to collect (tonnes)","उठान के अवशेष (टन)","ਚੁਕਾਈ ਲਈ ਰਹਿੰਦ-ਖੂੰਹਦ (ਟਨ)")}/><Text name="deadline" type="date" label={t("Collection deadline","उठान की आखिरी तारीख","ਚੁਕਾਈ ਦੀ ਆਖਰੀ ਤਾਰੀਖ")}/></ActionForm>:<button className="button button-white small" onClick={()=>go("fields")}>{t("Add a field first","पहले खेत जोड़ें","ਪਹਿਲਾਂ ਖੇਤ ਜੋੜੋ")}</button>}</>}
    <Records rows={pledges} none={t("No pledges recorded yet.","अभी कोई संकल्प दर्ज नहीं।","ਹਾਲੇ ਕੋਈ ਸਹੁੰ ਦਰਜ ਨਹੀਂ।")}>{row=><><strong>{String(fields.find(f=>f.id===row.field_id)?.name ?? row.field_id)} · {String(row.tonnes)} t</strong><p>{t("Collect by","उठान की तारीख","ਇਸ ਤੱਕ ਚੁਕਾਈ")} {String(row.deadline)}</p></>}</Records></section>}
    {tab==="collections"&&<Collections rows={collections} certificates={certificates} vehicles={vehicles} role={role} onSave={saved}/>}
    {tab==="payments"&&<Payments demo={demo} contracts={contracts} rows={list(records,"payments")} role={role} onSave={()=>void refresh(true)}/>}
    {tab==="certificates"&&<Certificates rows={certificates} role={role} onSave={saved}/>}
    {tab==="vehicles"&&role==="logistics"&&<section className="panel padded"><h2>Register a vehicle</h2><ActionForm action="vehicles" submit="Save vehicle" onSave={saved}><Text name="registration" label="Vehicle registration" min={2} max={32}/><NumberInput name="capacity" label="Capacity (tonnes)" max={100}/><Text name="service_area" label="Cities or districts served" min={2} max={240}/></ActionForm><Records rows={vehicles} none="Registered vehicles will appear here.">{row=><><strong>{String(row.registration)} · {String(row.capacity)} t</strong><p>{String(row.service_area)}</p></>}</Records></section>}
    {tab==="audit"&&role==="admin"&&<><section className="panel padded"><h2>Recent audit activity</h2><Records rows={list(records,"audit_log")} none="No audited events are recorded.">{row=><><strong>{state(row.action)} · {short(row.subject)}</strong><p>{stamp(String(row.created_at))} IST · member {short(row.actor)}</p></>}</Records></section><section className="panel padded"><h2>Recent members</h2><Records rows={list(records,"profiles")} none="No profiles found.">{row=><div className="record-title"><strong>{String(row.name)}</strong><span className="pill">{String(row.role)}</span></div>}</Records></section></>}
    {tab==="notifications"&&<section className="panel padded"><h2>{t("Notifications","सूचनाएँ","ਸੂਚਨਾਵਾਂ")}</h2>{unread>0&&<ActionForm action="read-notifications" submit={t("Mark all as read","सभी को पढ़ा चिह्नित करें","ਸਭ ਨੂੰ ਪੜ੍ਹਿਆ ਨਿਸ਼ਾਨ ਲਾਓ")} onSave={saved} small/>}<Records rows={notifications} none={t("You’re all caught up.","कोई नई सूचना नहीं है।","ਕੋਈ ਨਵੀਂ ਸੂਚਨਾ ਨਹੀਂ ਹੈ।")}>{row=>{const category=String(row.category);const labels:Record<string,string>={offer:t("Offer","प्रस्ताव","ਪੇਸ਼ਕਸ਼"),agreement:t("Agreement","अनुबंध","ਇਕਰਾਰ"),pickup:t("Pickup","उठान","ਚੁਕਾਈ"),certificate:t("Certificate","प्रमाणपत्र","ਸਰਟੀਫਿਕੇਟ")};return <><div className="record-title"><strong>{labels[category]}</strong><Status value={row.status}/></div><p>{stamp(String(row.created_at))} IST</p></>;}}</Records></section>}
    {tab==="help"&&<Saathi role={role} ready={assistantReady} go={go}/>}
    </div></div>
  </div>;
}
