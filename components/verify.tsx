"use client";
import {useEffect,useState,type FormEvent} from "react";
import {BadgeCheck,Download} from "lucide-react";
import {api,stamp} from "./net";
import {useLanguage} from "./language";

type Certificate={id:string;status:string;public_summary:string;issued_at:string;expires_at:string};
export function Verify({initialId}:{initialId:string}) {
  const {t}=useLanguage();
  const [id,setId]=useState(initialId),[query,setQuery]=useState(initialId);
  const [attempt,setAttempt]=useState(0),[busy,setBusy]=useState(!!initialId),[result,setResult]=useState<Certificate|null>(null),[error,setError]=useState("");
  useEffect(()=>{
    if(!query) return;
    const controller=new AbortController();
    api<Certificate>("/api/certificates/"+encodeURIComponent(query),{signal:controller.signal}).then(setResult).catch(err=>{if(!controller.signal.aborted)setError(err.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[query,attempt]);
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!id.trim()) return;setBusy(true);setError("");setResult(null);setQuery(id.trim());setAttempt(attempt+1);}
  return <div className="narrow page-space"><div className="page-heading"><div><div className="section-eyebrow"><BadgeCheck size={18}/> StubbleSwap</div><h1>{t("Verify a certificate","प्रमाणपत्र जाँचें","ਸਰਟੀਫਿਕੇਟ ਜਾਂਚੋ")}</h1><p>{t("Enter the ID printed on a Clean Field Certificate.","क्लीन फ़ील्ड प्रमाणपत्र पर छपी आईडी डालें।","ਕਲੀਨ ਫੀਲਡ ਸਰਟੀਫਿਕੇਟ 'ਤੇ ਛਪੀ ਆਈਡੀ ਭਰੋ।")}</p></div></div>
  <section className="panel padded"><form className="form-stack" onSubmit={submit}><label>{t("Certificate ID","प्रमाणपत्र आईडी","ਸਰਟੀਫਿਕੇਟ ਆਈਡੀ")}<input value={id} required maxLength={72} onChange={e=>setId(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false}/></label><button className="button button-dark" disabled={busy}>{busy?t("Checking…","जाँच जारी है…","ਜਾਂਚ ਜਾਰੀ ਹੈ…"):t("Check certificate","प्रमाणपत्र जाँचें","ਸਰਟੀਫਿਕੇਟ ਜਾਂਚੋ")}</button></form>
  {error&&<p role="alert" className="alert">{error}</p>}
  {result&&<div className="certificate-result" role="status"><span className={result.status==="verified"?"pill green":"pill"}>{result.status}</span><p>{result.public_summary}</p>
  <dl className="metric-list"><div><dt>{t("Issued","जारी किया","ਜਾਰੀ ਕੀਤਾ")}</dt><dd>{stamp(result.issued_at)} IST</dd></div><div><dt>{t("Expires","समाप्ति","ਮਿਆਦ")}</dt><dd>{stamp(result.expires_at)} IST</dd></div></dl>
  {result.status==="verified"&&<a href={"/api/certificates/"+result.id+"/pdf"} className="button button-white"><Download size={17}/>{t("Download PDF","पीडीएफ डाउनलोड करें","ਪੀਡੀਐਫ ਡਾਊਨਲੋਡ ਕਰੋ")}</a>}</div>}
  </section></div>;
}
