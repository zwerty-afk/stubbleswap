"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {ChevronDown, Globe2, Sprout, Menu, X} from "lucide-react";
import {useState} from "react";
import {useLanguage,type Language} from "./language";

export function Brand() {
  return <Link className="brand" href="/" aria-label="StubbleSwap home"><span className="brand-mark"><Sprout size={22} strokeWidth={2.2}/></span><span>Stubble<span className="brand-accent">Swap</span></span></Link>;
}

export function Header({signedIn}:{signedIn:boolean}) {
  const {lang,setLang,t}=useLanguage();
  const active=usePathname();
  const [open,setOpen]=useState(false);
  const assistantLabel=t("AI assistant","एआई सहायक","ਏਆਈ ਸਹਾਇਕ");
  const accountLabel=signedIn?t("My workspace","मेरा कार्यक्षेत्र","ਮੇਰਾ ਕਾਰਜ ਖੇਤਰ"):t("Login","लॉग इन","ਲੌਗ ਇਨ");
  const accountLink=signedIn?"/workspace":"/sign-in";
  const links=[["/intelligence",t("Live map","लाइव नक्शा","ਲਾਈਵ ਨਕਸ਼ਾ")],["/calculator",t("Earnings calculator","कमाई का हिसाब","ਕਮਾਈ ਕੈਲਕੂਲੇਟਰ")],["/verify",t("Verify certificate","प्रमाणपत्र जाँचें","ਸਰਟੀਫਿਕੇਟ ਜਾਂਚੋ")],["/workspace?assistant=1",assistantLabel]];
  return <header className="topbar"><div className="nav-container"><Brand/>
    <nav aria-label="Main navigation" className={open?"main-nav open":"main-nav"}>{links.map(([href,label])=><Link key={href} className={active===href?"active":""} aria-current={active===href?"page":undefined} href={href} onClick={()=>setOpen(false)}>{label}</Link>)}<Link className="mobile-workspace" href={accountLink} onClick={()=>setOpen(false)}>{accountLabel}</Link></nav>
    <div className="nav-actions"><label className="language"><Globe2 size={17} aria-hidden="true"/><select aria-label="Language" value={lang} onChange={e=>setLang(e.target.value as Language)}><option value="en">English</option><option value="hi">हिन्दी</option><option value="pa">ਪੰਜਾਬੀ</option></select><ChevronDown className="language-chevron" size={13} aria-hidden="true"/></label>
    <Link className="button button-dark nav-workspace" href={accountLink}>{accountLabel}</Link>
    <button className="icon-button menu-toggle" onClick={()=>setOpen(!open)} aria-label={open?"Close menu":"Open menu"} aria-expanded={open}>{open?<X size={20}/>:<Menu size={20}/>}</button></div>
  </div></header>;
}
export function Footer() {
  const {t}=useLanguage();
  return <footer className="footer"><div className="container footer-inner"><Brand/><p>{t("Built for India’s agricultural residue economy.","भारत की फसल अवशेष अर्थव्यवस्था के लिए।","ਭਾਰਤ ਦੀ ਫ਼ਸਲੀ ਰਹਿੰਦ-ਖੂੰਹਦ ਆਰਥਿਕਤਾ ਲਈ।")}</p><div><Link href="/about">{t("About","हमारे बारे में","ਸਾਡੇ ਬਾਰੇ")}</Link><Link href="/verify">{t("Verify a certificate","प्रमाणपत्र जाँचें","ਸਰਟੀਫਿਕੇਟ ਜਾਂਚੋ")}</Link></div></div></footer>;
}
