"use client";
import {useState} from "react";
import {Calculator as Icon,Leaf} from "lucide-react";
import {economics,residue} from "@/lib/domain";
import {rupees} from "./net";
import {useLanguage} from "./language";

export function Calculator() {
  const {t}=useLanguage();
  const [input,setInput]=useState({tonnes:0,acres:0,moisture:0,price:0,distance:0,baling:0,loading:0,labour:0,haulage:0,other:0});
  const [estimate,setEstimate]=useState({hectares:0,yieldPerHa:0,ratio:0,efficiency:0});
  const r=economics(input);
  const est=residue(estimate.hectares,estimate.yieldPerHa,estimate.ratio,estimate.efficiency);
  const labels={
    tonnes:t("Residue available (tonnes)","उपलब्ध अवशेष (टन)","ਉਪਲਬਧ ਰਹਿੰਦ-ਖੂੰਹਦ (ਟਨ)"),
    acres:t("Field size (acres)","खेत का आकार (एकड़)","ਖੇਤ ਦਾ ਆਕਾਰ (ਏਕੜ)"),
    moisture:t("Moisture (%)","नमी (%)","ਨਮੀ (%)"),
    price:t("Buyer offer (₹ per tonne)","खरीदार का भाव (₹ प्रति टन)","ਖਰੀਦਦਾਰ ਦੀ ਪੇਸ਼ਕਸ਼ (₹ ਪ੍ਰਤੀ ਟਨ)"),
    distance:t("Road distance (km)","सड़क की दूरी (किमी)","ਸੜਕ ਦੀ ਦੂਰੀ (ਕਿਮੀ)"),
    baling:t("Baling (₹ per tonne)","गाँठ बनाने की लागत (₹ प्रति टन)","ਗੱਠਾਂ ਦੀ ਲਾਗਤ (₹ ਪ੍ਰਤੀ ਟਨ)"),
    loading:t("Loading (₹ per tonne)","लदाई (₹ प्रति टन)","ਲਦਾਈ (₹ ਪ੍ਰਤੀ ਟਨ)"),
    labour:t("Labour (₹ per tonne)","मज़दूरी (₹ प्रति टन)","ਮਜ਼ਦੂਰੀ (₹ ਪ੍ਰਤੀ ਟਨ)"),
    haulage:t("Transport (₹ per tonne per km)","ढुलाई (₹ प्रति टन प्रति किमी)","ਢੁਆਈ (₹ ਪ੍ਰਤੀ ਟਨ ਪ੍ਰਤੀ ਕਿਮੀ)"),
    other:t("Other expenses (₹ total)","अन्य खर्च (कुल ₹)","ਹੋਰ ਖ਼ਰਚ (ਕੁੱਲ ₹)"),
  };
  const metrics=[[t("Gross revenue","कुल आमदनी","ਕੁੱਲ ਆਮਦਨ"),r.gross],[t("Collection expenses","उठान का खर्च","ਚੁਕਾਈ ਖ਼ਰਚ"),r.collection],[t("Transport","ढुलाई","ਢੁਆਈ"),r.transport],[t("Total expenses","कुल खर्च","ਕੁੱਲ ਖ਼ਰਚ"),r.cost],[t("Break-even price per tonne","खर्च पूरा करने का भाव प्रति टन","ਖ਼ਰਚ ਪੂਰਾ ਕਰਨ ਲਈ ਭਾਅ ਪ੍ਰਤੀ ਟਨ"),r.breakEven],[t("Earnings per acre","प्रति एकड़ कमाई","ਪ੍ਰਤੀ ਏਕੜ ਕਮਾਈ"),r.perAcre]] as const;
  return <div className="container page-space"><div className="page-heading"><div><div className="section-eyebrow"><Icon size={17}/> {t("Farmer tools","किसान के औज़ार","ਕਿਸਾਨ ਦੇ ਸੰਦ")}</div><h1>{t("Earnings calculator","कमाई का हिसाब","ਕਮਾਈ ਕੈਲਕੂਲੇਟਰ")}</h1><p>{t("Enter a buyer’s price and your costs to see what you could take home.","खरीदार का भाव और अपने खर्च डालकर संभावित कमाई देखें।","ਖਰੀਦਦਾਰ ਦਾ ਭਾਅ ਅਤੇ ਆਪਣੇ ਖ਼ਰਚ ਭਰ ਕੇ ਸੰਭਾਵੀ ਕਮਾਈ ਵੇਖੋ।")}</p></div></div>
    <div className="calculator-grid"><section className="panel padded"><h2>{t("Your harvest and costs","आपकी फसल और खर्च","ਤੁਹਾਡੀ ਫ਼ਸਲ ਅਤੇ ਖ਼ਰਚ")}</h2><div className="form-grid">{(Object.keys(labels) as (keyof typeof labels)[]).map(key=><label key={key}>{labels[key]}<input type="number" min={0} max={key==="moisture"?100:1000000} step="any" inputMode="decimal" value={input[key]||""} placeholder="0" onChange={e=>setInput({...input,[key]:Math.min(key==="moisture"?100:1000000,Math.max(0,e.target.valueAsNumber||0))})}/></label>)}</div></section>
    <aside className="calculator-result"><div className="section-eyebrow"><Leaf size={17}/> {t("Selling estimate","बिक्री का अनुमान","ਵਿਕਰੀ ਦਾ ਅੰਦਾਜ਼ਾ")}</div><h2>{t("What you could earn","संभावित कमाई","ਸੰਭਾਵੀ ਕਮਾਈ")}</h2><output aria-live="polite" className="money">{input.tonnes>0?rupees(r.net):"—"}</output><dl className="metric-list">{metrics.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{input.tonnes>0&&value!==null?rupees(value):"—"}</dd></div>)}</dl><p>{t("The buyer price applies to the as-sold weight. Estimated dry weight","खरीदार का भाव बिक्री के वज़न पर लागू है। अनुमानित सूखा वज़न","ਖਰੀਦਦਾਰ ਦਾ ਭਾਅ ਵਿਕਰੀ ਦੇ ਭਾਰ ਲਈ ਹੈ। ਅੰਦਾਜ਼ਨ ਸੁੱਕਾ ਭਾਰ")} <strong>{r.dryTonnes.toLocaleString("en-IN",{maximumFractionDigits:2})} t</strong></p></aside></div>
    <section className="panel padded satellite-panel"><h2>{t("Estimate residue quantity","अवशेष की मात्रा का अनुमान","ਰਹਿੰਦ-ਖੂੰਹਦ ਦੀ ਮਾਤਰਾ ਦਾ ਅੰਦਾਜ਼ਾ")}</h2><p className="muted">{t("Use your own crop yield, residue-to-grain ratio and collection rate.","अपनी फसल की उपज, अवशेष-अनाज अनुपात और उठान दर डालें।","ਆਪਣੀ ਫ਼ਸਲ ਦੀ ਪੈਦਾਵਾਰ, ਰਹਿੰਦ-ਖੂੰਹਦ ਅਨੁਪਾਤ ਅਤੇ ਚੁਕਾਈ ਦਰ ਭਰੋ।")}</p><div className="form-grid">
    {([["hectares",t("Cultivated hectares","खेती का क्षेत्र (हेक्टेयर)","ਖੇਤੀ ਦਾ ਰਕਬਾ (ਹੈਕਟੇਅਰ)")],["yieldPerHa",t("Crop yield (tonnes per hectare)","उपज (टन प्रति हेक्टेयर)","ਪੈਦਾਵਾਰ (ਟਨ ਪ੍ਰਤੀ ਹੈਕਟੇਅਰ)")],["ratio",t("Residue-to-grain ratio","अवशेष-अनाज अनुपात","ਰਹਿੰਦ-ਖੂੰਹਦ ਤੇ ਅਨਾਜ ਦਾ ਅਨੁਪਾਤ")],["efficiency",t("Recoverable share (%)","इकट्ठा करने योग्य हिस्सा (%)","ਇਕੱਠਾ ਹੋਣ ਵਾਲਾ ਹਿੱਸਾ (%)")]] as const).map(([key,label])=><label key={key}>{label}<input type="number" min={0} max={key==="efficiency"?100:100000} step="any" inputMode="decimal" value={estimate[key]||""} placeholder="0" onChange={e=>setEstimate({...estimate,[key]:Math.min(key==="efficiency"?100:100000,Math.max(0,e.target.valueAsNumber||0))})}/></label>)}</div>
    <p>{t("Total estimated residue","कुल अनुमानित अवशेष","ਕੁੱਲ ਅੰਦਾਜ਼ਨ ਰਹਿੰਦ-ਖੂੰਹਦ")} <strong>{est.total.toLocaleString("en-IN",{maximumFractionDigits:2})} t</strong> · {t("Recoverable","इकट्ठा करने योग्य","ਇਕੱਠਾ ਹੋ ਸਕਦਾ ਹੈ")} <strong>{est.recoverable.toLocaleString("en-IN",{maximumFractionDigits:2})} t</strong></p>
    <button className="button button-dark" type="button" disabled={!est.recoverable} onClick={()=>setInput({...input,tonnes:Math.round(est.recoverable*100)/100,acres:Math.round(estimate.hectares*247.1054)/100})}>{t("Use estimate above","ऊपर इस अनुमान का उपयोग करें","ਉੱਪਰ ਇਹ ਅੰਦਾਜ਼ਾ ਵਰਤੋ")}</button></section></div>;
}
