"use client";

import Link from "next/link";
import {useState,type FormEvent} from "react";
import {ArrowRight,ShieldCheck,Sprout,Store,Truck,Wheat} from "lucide-react";
import type {Role} from "@/lib/workspace";
import {useLanguage} from "./language";
import {post} from "./net";

const demoRoles = [
  {role:"farmer",Icon:Wheat,label:["Farmer","किसान","ਕਿਸਾਨ"]},
  {role:"buyer",Icon:Store,label:["Buyer","खरीदार","ਖਰੀਦਦਾਰ"]},
  {role:"logistics",Icon:Truck,label:["Transport provider","परिवहन प्रदाता","ਆਵਾਜਾਈ ਸੇਵਾ"]},
  {role:"admin",Icon:ShieldCheck,label:["Demo administrator","डेमो व्यवस्थापक","ਡੈਮੋ ਪ੍ਰਬੰਧਕ"]},
] as const;

export function SignIn({initialRole,confirmationFailed,showAssistant,allowDemo}:{initialRole?:string;confirmationFailed:boolean;showAssistant:boolean;allowDemo:boolean}) {
  const {t}=useLanguage();
  const [register,setRegister]=useState(!!initialRole);
  const [role,setRole]=useState(initialRole ?? "farmer");
  const [confirmationError,setConfirmationError]=useState(confirmationFailed);
  const [error,setError]=useState("");
  const [demoError,setDemoError]=useState("");
  const [success,setSuccess]=useState(false);
  const [pending,setPending]=useState<Role|"account"|null>(null);
  const workspace=showAssistant?"/workspace?assistant=1":"/workspace";

  function changeMode(createAccount:boolean) {
    setRegister(createAccount);
    setConfirmationError(false);
    setError("");
    setSuccess(false);
  }

  async function openDemo(demoRole:Role){
    if(pending)return;
    setDemoError("");
    setPending(demoRole);
    try{
      await post("/api/auth/demo",{role:demoRole});
      window.location.assign(workspace);
    }catch(error){
      setDemoError((error as Error).message);
      setPending(null);
    }
  }

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(pending)return;
    setError("");
    setConfirmationError(false);
    setSuccess(false);
    setPending("account");
    const values=Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result=await post<{signedIn:boolean}>("/api/auth/"+(register?"register":"signin"),register?{...values,role,assistant:showAssistant}:values);
      if(result.signedIn){
        window.location.assign(workspace);
        return;
      }
      setSuccess(true);
      setPending(null);
    } catch(error) {
      setError((error as Error).message);
      setPending(null);
    }
  }

  return <div className="container page-space auth-layout">
    <div className="auth-intro">
      <div className="section-eyebrow"><Sprout size={17}/> StubbleSwap</div>
      <h1>{register?t("Get started","शुरू करें","ਸ਼ੁਰੂ ਕਰੋ"):t("Welcome back","फिर से स्वागत है","ਜੀ ਆਇਆਂ ਨੂੰ")}</h1>
      <p className="muted">{t("Your harvest, offers, and pickups in one workspace.","फसल, भाव और उठान की जानकारी एक जगह।","ਫ਼ਸਲ, ਪੇਸ਼ਕਸ਼ਾਂ ਅਤੇ ਚੁਕਾਈ ਦੀ ਜਾਣਕਾਰੀ ਇੱਕੋ ਥਾਂ।")}</p>
      {showAssistant&&<p className="muted">{t("Sign in to open the AI assistant.","एआई सहायक खोलने के लिए लॉग इन करें।","ਏਆਈ ਸਹਾਇਕ ਖੋਲ੍ਹਣ ਲਈ ਲੌਗ ਇਨ ਕਰੋ।")}</p>}
      {allowDemo&&<section className="panel padded auth-demo" aria-labelledby="demo-heading">
        <h2 id="demo-heading">{t("Try a demo","डेमो आज़माएँ","ਡੈਮੋ ਅਜ਼ਮਾਓ")}</h2>
        <p className="muted">{t("Choose a role to open a workspace with sample records. No email or password needed.","नमूना रिकॉर्ड वाला कार्यक्षेत्र खोलने के लिए भूमिका चुनें। ईमेल या पासवर्ड की ज़रूरत नहीं है।","ਨਮੂਨਾ ਰਿਕਾਰਡਾਂ ਵਾਲਾ ਕਾਰਜ ਖੇਤਰ ਖੋਲ੍ਹਣ ਲਈ ਭੂਮਿਕਾ ਚੁਣੋ। ਈਮੇਲ ਜਾਂ ਪਾਸਵਰਡ ਦੀ ਲੋੜ ਨਹੀਂ।")}</p>
        <div className="auth-demo-roles" aria-busy={pending!==null&&pending!=="account"}>
          {demoRoles.map(({role,Icon,label})=><button className="button button-white" key={role} type="button" disabled={pending!==null} onClick={()=>void openDemo(role)}>
            <Icon size={18} aria-hidden="true"/>
            <span>{t(label[0],label[1],label[2])}</span>
            <ArrowRight size={16} aria-hidden="true"/>
          </button>)}
        </div>
        {pending&&pending!=="account"&&<p role="status">{t("Opening your demo workspace…","डेमो कार्यक्षेत्र खोल रहे हैं…","ਡੈਮੋ ਕਾਰਜ ਖੇਤਰ ਖੋਲ੍ਹ ਰਹੇ ਹਾਂ…")}</p>}
        {demoError&&<p role="alert" className="alert">{demoError}</p>}
      </section>}
      <p className="auth-note"><Link href="/calculator">{t("Estimate earnings without an account","बिना खाते कमाई का अनुमान लगाएँ","ਖਾਤੇ ਤੋਂ ਬਿਨਾਂ ਕਮਾਈ ਦਾ ਅੰਦਾਜ਼ਾ ਲਗਾਓ")}</Link></p>
    </div>
    <section className="panel padded">
      <div className="tab-row" aria-label={t("Account action","खाता विकल्प","ਖਾਤਾ ਚੋਣ")}>
        <button type="button" disabled={pending!==null} aria-pressed={!register} onClick={()=>changeMode(false)}>{t("Sign in","साइन इन","ਸਾਈਨ ਇਨ")}</button>
        <button type="button" disabled={pending!==null} aria-pressed={register} onClick={()=>changeMode(true)}>{t("Create an account","खाता बनाएँ","ਖਾਤਾ ਬਣਾਓ")}</button>
      </div>
      <form className="form-stack" onSubmit={submit}>
        {register&&<>
          <label>{t("Your name or business","आपका नाम या व्यवसाय","ਤੁਹਾਡਾ ਨਾਮ ਜਾਂ ਕਾਰੋਬਾਰ")}<input name="name" required minLength={2} maxLength={100} autoComplete="name"/></label>
          <label>{t("I am joining as","मैं जुड़ रहा हूँ","ਮੈਂ ਸ਼ਾਮਲ ਹੋ ਰਿਹਾ ਹਾਂ")}<select value={role} onChange={e=>setRole(e.target.value)}>
            {demoRoles.filter(item=>item.role!=="admin").map(({role,label})=><option key={role} value={role}>{t(label[0],label[1],label[2])}</option>)}
          </select></label>
        </>}
        <label>{t("Email address","ईमेल पता","ਈਮੇਲ ਪਤਾ")}<input type="email" name="email" required maxLength={254} autoComplete="email"/></label>
        <label>{t("Password","पासवर्ड","ਪਾਸਵਰਡ")}<input type="password" name="password" required minLength={register?8:undefined} maxLength={128} autoComplete={register?"new-password":"current-password"}/></label>
        {confirmationError&&<p role="alert" className="alert">{t("That confirmation link is invalid or expired.","पुष्टि लिंक गलत है या समाप्त हो गया।","ਪੁਸ਼ਟੀ ਲਿੰਕ ਗਲਤ ਹੈ ਜਾਂ ਮਿਆਦ ਪੁੱਗ ਗਈ।")}</p>}
        {error&&<p role="alert" className="alert">{error}</p>}
        {success&&<p role="status" className="success">{t("Check your email for a confirmation link.","पुष्टि लिंक के लिए अपना ईमेल देखें।","ਪੁਸ਼ਟੀ ਲਿੰਕ ਲਈ ਆਪਣੀ ਈਮੇਲ ਵੇਖੋ।")}</p>}
        <button className="button button-dark" disabled={pending!==null}>{pending==="account"?t("Please wait…","कृपया प्रतीक्षा करें…","ਉਡੀਕ ਕਰੋ…"):register?t("Create an account","खाता बनाएँ","ਖਾਤਾ ਬਣਾਓ"):t("Sign in","साइन इन","ਸਾਈਨ ਇਨ")}</button>
      </form>
    </section>
  </div>;
}
