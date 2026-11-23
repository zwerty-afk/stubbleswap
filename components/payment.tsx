"use client";
import {useState} from "react";
import type {Row} from "@/lib/workspace";
import {post,rupees} from "./net";
import {useLanguage} from "./language";

type CheckoutConfig={key:string;order_id:string;amount:number;currency:"INR";name:string;description:string;handler:()=>void;modal:{ondismiss:()=>void}};
type CheckoutWindow=Window & {Razorpay?:new(config:CheckoutConfig)=>{open:()=>void}};
let loading:Promise<void>|undefined;
function script() {
  if((window as CheckoutWindow).Razorpay) return Promise.resolve();
  if(!loading) loading=new Promise<void>((resolve,reject)=>{
    const el=document.createElement("script");
    el.src="https://checkout.razorpay.com/v1/checkout.js";
    const timer=window.setTimeout(()=>{el.remove();reject(new Error("Razorpay checkout could not be loaded."));},12000);
    el.onload=()=>{clearTimeout(timer);resolve();};
    el.onerror=()=>{clearTimeout(timer);el.remove();reject(new Error("Razorpay checkout could not be loaded."));};
    document.head.append(el);
  }).catch(error=>{loading=undefined;throw error;});
  return loading;
}
export function Payments({contracts,rows,role,onSave,demo}:{contracts:Row[];rows:Row[];role:string;demo:boolean;onSave:()=>void}) {
  const {t}=useLanguage();
  const [error,setError]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
  async function checkout(contract:string,purpose:string) {
    setBusy(true);setError("");setStatus("");
    try {
      if(demo){
        const result=await post<{amount:number}>("/api/payments/order",{contract,purpose});
        setStatus("Demo payment recorded for "+rupees(result.amount/100)+".");
        setBusy(false);onSave();return;
      }
      await script();
      const Constructor=(window as CheckoutWindow).Razorpay;
      if(!Constructor) throw new Error("Razorpay checkout is unavailable.");
      const order=await post<{key:string;orderId:string;amount:number}>("/api/payments/order",{contract,purpose});
      new Constructor({key:order.key,order_id:order.orderId,amount:order.amount,currency:"INR",name:"StubbleSwap",description:"Test Mode "+purpose,
        handler:()=>{setStatus("Checkout returned. Waiting for Razorpay webhook confirmation.");setBusy(false);onSave();},modal:{ondismiss:()=>setBusy(false)}}).open();
    } catch(error){setError((error as Error).message);setBusy(false);}
  }
  return <section className="panel padded"><h2>{t("Payments","भुगतान","ਭੁਗਤਾਨ")}</h2>
    <p className="muted">{demo?"Payments are simulated locally.":t("Razorpay Test Mode. No funds move through this workspace.","Razorpay परीक्षण मोड। इस कार्यक्षेत्र से धन नहीं भेजा जाता।","Razorpay ਟੈਸਟ ਮੋਡ। ਇਸ ਕਾਰਜ ਖੇਤਰ ਰਾਹੀਂ ਪੈਸੇ ਨਹੀਂ ਭੇਜੇ ਜਾਂਦੇ।")}</p>
    {error&&<p className="alert" role="alert">{error}</p>}{status&&<p className="success" role="status">{status}</p>}
    {contracts.length?<div className="record-list">{contracts.map(deal=><article className="record" key={deal.id}><strong>{t("Agreement","अनुबंध","ਇਕਰਾਰ")} {deal.id.slice(0,8)} · {rupees(Number(deal.amount))}</strong>
      {rows.filter(r=>r.contract_id===deal.id).map(row=><p key={row.id}>{String(row.purpose)} · {rupees(Number(row.amount_paise)/100)} · {String(row.state)}</p>)}
      {role==="buyer"&&<details><summary>Open a test checkout</summary><p>An eligible pledge receives a 20% advance. A confirmed vehicle and pickup raise it to 25%. Balances require confirmed delivery and a verified clean-field inspection.</p><div className="row-actions"><button className="button button-white small" disabled={busy} onClick={()=>void checkout(deal.id,"advance")}>Test advance</button><button className="button button-white small" disabled={busy} onClick={()=>void checkout(deal.id,"balance")}>Test balance</button></div></details>}
    </article>)}</div>:<p className="muted">{t("Payments are linked to accepted offers.","भुगतान स्वीकृत प्रस्तावों से जुड़े हैं।","ਭੁਗਤਾਨ ਮਨਜ਼ੂਰ ਪੇਸ਼ਕਸ਼ਾਂ ਨਾਲ ਜੁੜੇ ਹਨ।")}</p>}
  </section>;
}
