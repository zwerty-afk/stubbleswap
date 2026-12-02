"use client";
import Link from "next/link";
import {useState,type FormEvent} from "react";
import {Sprout} from "lucide-react";
import {useLanguage} from "./language";
import {post} from "./net";

export function SignIn({initialRole,confirmationFailed,showAssistant,allowDemo}:{initialRole?:string;confirmationFailed:boolean;showAssistant:boolean;allowDemo:boolean}) {
  const {t}=useLanguage();
  const [demo,setDemo]=useState(false);
  const [register,setRegister]=useState(!!initialRole);
  const [role,setRole]=useState(initialRole ?? "farmer");
  const [error,setError]=useState(confirmationFailed?t("That confirmation link is invalid or expired.","पुष्टि लिंक गलत है या समाप्त हो गया।","ਪੁਸ਼ਟੀ ਲਿੰਕ ਗਲਤ ਹੈ ਜਾਂ ਮਿਆਦ ਪੁੱਗ ਗਈ।"):"");
  const [success,setSuccess]=useState(false),[busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setSuccess(false);setBusy(true);
    const values=Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result=await post<{signedIn:boolean;demo?:boolean}>("/api/auth/"+(register?"register":"signin"),register?{...values,role,assistant:showAssistant,demo}:{...values,role,demo});
      if(result.signedIn) window.location.assign(showAssistant?"/workspace?assistant=1":"/workspace");
      else setSuccess(true);
    } catch(error) {setError((error as Error).message);}
    finally {setBusy(false);}
  }
  return <div className="container page-space auth-layout"><div className="auth-intro"><div className="section-eyebrow"><Sprout size={17}/> StubbleSwap</div><h1>{register?t("Get started","शुरू करें","ਸ਼ੁਰੂ ਕਰੋ"):t("Welcome back","फिर से स्वागत है","ਜੀ ਆਇਆਂ ਨੂੰ")}</h1><p className="muted">{t("Your harvest, offers, and pickups in one workspace.","फसल, भाव और उठान की जानकारी एक जगह।","ਫ਼ਸਲ, ਪੇਸ਼ਕਸ਼ਾਂ ਅਤੇ ਚੁਕਾਈ ਦੀ ਜਾਣਕਾਰੀ ਇੱਕੋ ਥਾਂ।")}</p>{showAssistant&&<p className="muted">{t("Sign in to open the AI assistant.","एआई सहायक खोलने के लिए लॉग इन करें।","ਏਆਈ ਸਹਾਇਕ ਖੋਲ੍ਹਣ ਲਈ ਲੌਗ ਇਨ ਕਰੋ।")}</p>}<p className="auth-note"><Link className="button button-white" href="/calculator">{t("Estimate earnings without an account","बिना खाते कमाई का अनुमान लगाएँ","ਖਾਤੇ ਤੋਂ ਬਿਨਾਂ ਕਮਾਈ ਦਾ ਅੰਦਾਜ਼ਾ ਲਗਾਓ")}</Link></p></div>
  <section className="panel padded">
    <div className="tab-row" aria-label={t("Account action","खाता विकल्प","ਖਾਤਾ ਚੋਣ")}><button type="button" aria-pressed={!register} onClick={()=>{setRegister(false);setError("");setSuccess(false);}}>{t("Sign in","साइन इन","ਸਾਈਨ ਇਨ")}</button><button type="button" aria-pressed={register} onClick={()=>{setRegister(true);setError("");setSuccess(false);}}>{t("Create an account","खाता बनाएँ","ਖਾਤਾ ਬਣਾਓ")}</button></div>
    <form className="form-stack" onSubmit={submit}>
      {allowDemo&&<div><label className="checkbox-row"><input type="checkbox" checked={demo} onChange={event=>{setDemo(event.target.checked);if(!event.target.checked&&role==="admin")setRole("farmer");setError("");setSuccess(false);}}/> {t("Use a demo account","डेमो खाता इस्तेमाल करें","ਡੈਮੋ ਖਾਤਾ ਵਰਤੋ")}</label>{demo&&<p className="muted">Choose a role and use any valid-looking email and a made-up password. Sample data is isolated from real accounts. Hosted demo changes may reset.</p>}</div>}
      {(register||demo)&&<><label>{t("Your name or business","आपका नाम या व्यवसाय","ਤੁਹਾਡਾ ਨਾਮ ਜਾਂ ਕਾਰੋਬਾਰ")}<input name="name" required minLength={2} maxLength={100} autoComplete="name"/></label>
      <label>{t("I am joining as","मैं जुड़ रहा हूँ","ਮੈਂ ਸ਼ਾਮਲ ਹੋ ਰਿਹਾ ਹਾਂ")}<select value={role} onChange={e=>setRole(e.target.value)}><option value="farmer">{t("Farmer","किसान","ਕਿਸਾਨ")}</option><option value="buyer">{t("Buyer","खरीदार","ਖਰੀਦਦਾਰ")}</option><option value="logistics">{t("Transport provider","परिवहन प्रदाता","ਆਵਾਜਾਈ ਸੇਵਾ")}</option>{demo&&<option value="admin">Demo administrator</option>}</select></label></>}
      <label>{t("Email address","ईमेल पता","ਈਮੇਲ ਪਤਾ")}<input type="email" name="email" required maxLength={254} autoComplete="email"/></label>
      <label>{t("Password","पासवर्ड","ਪਾਸਵਰਡ")}<input type="password" name="password" required minLength={register&&!demo?8:undefined} maxLength={128} autoComplete={register?"new-password":"current-password"}/></label>
      {error&&<p role="alert" className="alert">{error}</p>}
      {success&&<p role="status" className="success">{t("Check your email for a confirmation link.","पुष्टि लिंक के लिए अपना ईमेल देखें।","ਪੁਸ਼ਟੀ ਲਿੰਕ ਲਈ ਆਪਣੀ ਈਮੇਲ ਵੇਖੋ।")}</p>}
      <button className="button button-dark" disabled={busy}>{busy?t("Please wait…","कृपया प्रतीक्षा करें…","ਉਡੀਕ ਕਰੋ…"):register?t("Create an account","खाता बनाएँ","ਖਾਤਾ ਬਣਾਓ"):t("Sign in","साइन इन","ਸਾਈਨ ਇਨ")}</button>
    </form>
  </section></div>;
}
