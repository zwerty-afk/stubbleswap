"use client";
import {useState,type FormEvent} from "react";
import {MessageCircle} from "lucide-react";
import type {Role} from "@/lib/workspace";
import {useLanguage} from "./language";
import {post} from "./net";

type Phrase=[string,string,string];
const prompts:Record<Role,Phrase[]> = {
 farmer:[
  ["Which open offer should I review first, and when does it expire?","मुझे पहले कौन सा खुला प्रस्ताव देखना चाहिए और उसकी आखिरी तारीख क्या है?","ਮੈਂ ਪਹਿਲਾਂ ਕਿਹੜੀ ਖੁੱਲ੍ਹੀ ਪੇਸ਼ਕਸ਼ ਵੇਖਾਂ ਅਤੇ ਉਸਦੀ ਆਖਰੀ ਤਾਰੀਖ ਕੀ ਹੈ?"],
  ["What needs attention in my stored lots and pickups?","मेरे भंडारित लॉट और उठान में किस पर ध्यान देना चाहिए?","ਮੇਰੇ ਸਟੋਰ ਕੀਤੇ ਲਾਟਾਂ ਅਤੇ ਚੁਕਾਈ ਵਿੱਚ ਕਿਸ ਵੱਲ ਧਿਆਨ ਦੇਣਾ ਚਾਹੀਦਾ ਹੈ?"],
 ],
 buyer:[
  ["Summarise my procurement requirements and matching supply.","मेरी खरीद की ज़रूरत और उससे मेल खाते अवशेष बताएँ।","ਮੇਰੀ ਖਰੀਦ ਦੀ ਲੋੜ ਅਤੇ ਉਸ ਨਾਲ ਮਿਲਦੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਦੱਸੋ।"],
  ["Which of my agreements is waiting for collection?","मेरे किस समझौते में उठान बाकी है?","ਮੇਰੇ ਕਿਹੜੇ ਇਕਰਾਰ ਵਿੱਚ ਚੁਕਾਈ ਬਾਕੀ ਹੈ?"],
 ],
 logistics:[["Summarise my assigned pickups and what I should check next.","मुझे सौंपे गए उठान और अगला काम बताएँ।","ਮੈਨੂੰ ਸੌਂਪੀਆਂ ਚੁਕਾਈਆਂ ਅਤੇ ਅਗਲਾ ਕੰਮ ਦੱਸੋ।"]],
 admin:[["Which collections are delivered and may need review?","किन डिलीवरी की समीक्षा करनी है?","ਕਿਹੜੀਆਂ ਡਿਲੀਵਰੀਆਂ ਦੀ ਸਮੀਖਿਆ ਕਰਨੀ ਹੈ?"]],
};
export function Saathi({role,ready,go}:{role:Role;ready:boolean;go:(tab:string)=>void}){
 const {lang,t}=useLanguage();
 const [question,setQuestion]=useState("");
 const [messages,setMessages]=useState<{question:string;answer:string}[]>([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 async function ask(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  const message=question.trim();
  if(message.length<2||busy)return;
  setBusy(true);setError("");
  try{
   const data=await post<{answer:string}>("/api/workspace/assistant",{question:message,language:lang});
   setMessages(current=>[...current.slice(-7),{question:message,answer:data.answer}]);
   setQuestion("");
  }catch(e){setError((e as Error).message);}
  finally{setBusy(false);}
 }
 return <section className="panel padded saathi"><h2><MessageCircle size={23}/> {t("Saathi AI assistant","साथी एआई सहायक","ਸਾਥੀ ਏਆਈ ਸਹਾਇਕ")}</h2>
  <p className="muted">{t("Get help with your workspace records in your preferred language.","अपनी भाषा में अपने कार्यक्षेत्र की जानकारी समझें।","ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਕਾਰਜ ਖੇਤਰ ਦੇ ਰਿਕਾਰਡ ਸਮਝੋ।")}</p>
  <div className="row-actions">{role==="farmer"||role==="buyer"?<button type="button" className="button button-white small" onClick={()=>go("offers")}>{t("Open offers and agreements","प्रस्ताव और समझौते खोलें","ਪੇਸ਼ਕਸ਼ਾਂ ਅਤੇ ਇਕਰਾਰ ਖੋਲ੍ਹੋ")}</button>:null}<button type="button" className="button button-white small" onClick={()=>go("collections")}>{t("Open pickups","उठान खोलें","ਚੁਕਾਈ ਖੋਲ੍ਹੋ")}</button></div>
  {ready?<><div className="row-actions saathi-prompts">{prompts[role].map(phrase=><button key={phrase[0]} type="button" className="button button-white small" disabled={busy} onClick={()=>setQuestion(t(...phrase))}>{t(...phrase)}</button>)}</div>
  <div className="saathi-thread" aria-live="polite">{messages.map(({question,answer},i)=><article key={i}><p className="saathi-question">{question}</p><p className="assistant-answer">{answer}</p></article>)}</div>
  <form className="form-stack" onSubmit={ask}><label>{t("Your question","आपका सवाल","ਤੁਹਾਡਾ ਸਵਾਲ")}<textarea value={question} onChange={e=>setQuestion(e.target.value)} minLength={2} maxLength={1000} rows={3} required disabled={busy}/></label>
   {error&&<p role="alert" className="alert">{error}</p>}
   <button className="button button-dark" disabled={busy}>{busy?t("Looking up your records…","आपकी जानकारी देख रहे हैं…","ਤੁਹਾਡੇ ਰਿਕਾਰਡ ਵੇਖ ਰਹੇ ਹਾਂ…"):t("Ask Saathi","साथी से पूछें","ਸਾਥੀ ਨੂੰ ਪੁੱਛੋ")}</button>
  </form></>:<p role="status">{t("AI assistance is currently unavailable.","एआई सहायता अभी उपलब्ध नहीं है।","ਏਆਈ ਸਹਾਇਤਾ ਇਸ ਵੇਲੇ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।")}</p>}
 </section>;
}
