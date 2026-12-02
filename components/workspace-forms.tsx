"use client";
import {useState,type FormEvent,type ReactNode} from "react";
import {crops} from "@/lib/domain";
import {useLanguage} from "./language";
import {VoiceFill} from "./voice-fill";
import {PlacePicker} from "./place-picker";
import {post,type Place} from "./net";

export function ActionForm({action,fixed,children,place=false,submit,onSave,small=false,reset=true}:{action:string;fixed?:Record<string,unknown>;children?:ReactNode;place?:boolean;submit:string;onSave:(result:unknown)=>void;small?:boolean;reset?:boolean}) {
  const {t}=useLanguage();
  const [location,setLocation]=useState<Place|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  async function run(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=event.currentTarget;
    const data:Record<string,unknown>=Object.fromEntries(new FormData(form));
    for(const element of Array.from(form.elements)) {
      if(element instanceof HTMLInputElement && element.name && element.type==="number") data[element.name]=element.valueAsNumber;
      if(element instanceof HTMLInputElement && element.name && element.type==="datetime-local" && element.value) data[element.name]=new Date(element.value+":00+05:30").toISOString();
    }
    if(place&&!location) {setError(t("Select a location from the search results.","खोज परिणामों में से जगह चुनें।","ਖੋਜ ਨਤੀਜਿਆਂ ਵਿੱਚੋਂ ਥਾਂ ਚੁਣੋ।"));return;}
    if(location) Object.assign(data,{place:location.label,lat:location.lat,lon:location.lon});
    setBusy(true);setError("");
    try {
      const result=await post("/api/workspace/"+action,{...data,...fixed});
      if(reset){form.reset();setLocation(null);}
      onSave(result);
    } catch(error){setError((error as Error).message);}
    finally{setBusy(false);}
  }
  return <form className={small?"form-stack compact-form":"form-stack"} onSubmit={run}>
    {(action==="fields"||action==="list")&&<VoiceFill action={action}/>}
    {children}{place&&<PlacePicker selected={location} onPick={setLocation}/>}
    {error&&<p className="alert" role="alert">{error}</p>}
    <button className={"button button-dark"+(small?" small":"")} disabled={busy}>{busy?t("Please wait…","कृपया प्रतीक्षा करें…","ਉਡੀਕ ਕਰੋ…"):submit}</button>
  </form>;
}
export function Text({name,label,max=100,min=1,type="text"}:{name:string;label:string;max?:number;min?:number;type?:string}) {
  return <label>{label}<input name={name} type={type} minLength={min} maxLength={max} required/></label>;
}
export function NumberInput({name,label,max=100000,min=.01,step="any",value}:{name:string;label:string;max?:number;min?:number;step?:string;value?:number}) {
  return <label>{label}<input name={name} type="number" inputMode="decimal" step={step} required min={min} max={max} defaultValue={value}/></label>;
}
export function Select({name,label,options,defaultValue}:{name:string;label:string;options:{value:string;label:string}[];defaultValue?:string}) {
  const {t}=useLanguage();
  return <label>{label}<select required name={name} defaultValue={defaultValue ?? ""}><option value="" disabled>{t("Choose one","एक चुनें","ਇੱਕ ਚੁਣੋ")}</option>{options.map(({value,label})=><option key={value} value={value}>{label}</option>)}</select></label>;
}
export function CropInput() {
  const {t}=useLanguage();
  const hi=["धान","गेहूँ","मक्का","गन्ना","कपास","बाजरा","दालें","तिलहन","अन्य"];
  const pa=["ਝੋਨਾ","ਕਣਕ","ਮੱਕੀ","ਗੰਨਾ","ਕਪਾਹ","ਬਾਜਰਾ","ਦਾਲਾਂ","ਤੇਲ ਬੀਜ","ਹੋਰ"];
  return <Select name="crop" label={t("Crop","फसल","ਫ਼ਸਲ")} options={crops.map((crop,i)=>({value:crop,label:t(crop,hi[i],pa[i])}))}/>;
}
