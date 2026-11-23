"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";

export type Language="en"|"hi"|"pa";
const LanguageContext=createContext<{lang:Language;setLang:(lang:Language)=>void}>({lang:"en",setLang:()=>{}});
export function LanguageProvider({children}:{children:ReactNode}) {
  const [lang,setLang]=useState<Language>("en");
  useEffect(()=>{
    const saved=localStorage.getItem("stubbleswap-language");
    if(saved==="hi" || saved==="pa") setLang(saved);
  },[]);
  useEffect(()=>{document.documentElement.lang=lang;},[lang]);
  return <LanguageContext.Provider value={{lang,setLang:(selected)=>{localStorage.setItem("stubbleswap-language",selected);setLang(selected);}}}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const {lang,setLang}=useContext(LanguageContext);
  return {lang,setLang,t:(en:string,hi:string,pa:string)=>lang==="hi"?hi:lang==="pa"?pa:en};
}
