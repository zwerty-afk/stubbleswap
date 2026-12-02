"use client";
import {useEffect,useRef,useState} from "react";
import {Mic,Square} from "lucide-react";
import {api} from "./net";
import {useLanguage} from "./language";

export function VoiceFill({action}:{action:"fields"|"list"}){
  const {lang,t}=useLanguage();
  const root=useRef<HTMLDivElement>(null);
  const active=useRef<{recorder:MediaRecorder;timer:number}|null>(null);
  const mounted=useRef(false);
  const [state,setState]=useState<"idle"|"starting"|"recording"|"processing">("idle");
  const [error,setError]=useState("");
  const [transcript,setTranscript]=useState("");
  const [filled,setFilled]=useState(false);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{
      mounted.current=false;
      const recording=active.current;
      if(!recording)return;
      clearTimeout(recording.timer);
      recording.recorder.onstop=null;
      recording.recorder.stream.getTracks().forEach(track=>track.stop());
    };
  },[]);
  function stop(){
    const recording=active.current;
    if(recording?.recorder.state==="recording")recording.recorder.stop();
  }
  async function start(){
    setError("");setTranscript("");setFilled(false);setState("starting");
    let stream:MediaStream|undefined;
    try{
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw new Error(t("Recording is unavailable on this device.","इस डिवाइस पर रिकॉर्डिंग उपलब्ध नहीं है।","ਇਸ ਡਿਵਾਈਸ ਤੇ ਰਿਕਾਰਡਿੰਗ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।"));
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!mounted.current){stream.getTracks().forEach(track=>track.stop());return;}
      const recorder=new MediaRecorder(stream);
      const pieces:Blob[]=[];
      recorder.ondataavailable=event=>{if(event.data.size)pieces.push(event.data);};
      recorder.onstop=async()=>{
        clearTimeout(active.current?.timer);
        active.current=null;
        recorder.stream.getTracks().forEach(track=>track.stop());
        if(!mounted.current)return;
        setState("processing");
        try{
          const contentType=recorder.mimeType||pieces[0]?.type||"audio/webm";
          const body=new FormData();
          body.set("audio",new Blob(pieces,{type:contentType}),contentType.includes("mp4")?"speech.m4a":contentType.includes("ogg")?"speech.ogg":"speech.webm");
          body.set("language",lang);body.set("action",action);
          const result=await api<{transcript:string;fields:Record<string,string|number>}>("/api/voice-fill",{method:"POST",body});
          if(!mounted.current)return;
          setTranscript(result.transcript);
          const form=root.current?.closest("form");
          let count=0;
          for(const [name,value] of Object.entries(result.fields)){
            const input=form?.elements.namedItem(name);
            if(input instanceof HTMLInputElement||input instanceof HTMLSelectElement){input.value=String(value);count++;}
          }
          setFilled(count>0);
        }catch(e){if(mounted.current)setError((e as Error).message);}
        finally{if(mounted.current)setState("idle");}
      };
      recorder.start();
      active.current={recorder,timer:window.setTimeout(stop,20000)};
      setState("recording");
    }catch(e){
      stream?.getTracks().forEach(track=>track.stop());
      if(mounted.current){setError((e as Error).message);setState("idle");}
    }
  }
  return <div ref={root} className="voice-panel">
    <button className="button button-white small" type="button" disabled={state==="starting"||state==="processing"} onClick={state==="recording"?stop:()=>void start()}>
      {state==="recording"?<Square size={16}/>:<Mic size={16}/>}
      {state==="recording"?t("Stop recording","रिकॉर्डिंग रोकें","ਰਿਕਾਰਡਿੰਗ ਰੋਕੋ"):state==="processing"?t("Listening to your recording…","रिकॉर्डिंग पढ़ रहे हैं…","ਰਿਕਾਰਡਿੰਗ ਪੜ੍ਹ ਰਹੇ ਹਾਂ…"):t("Fill by speaking","बोलकर भरें","ਬੋਲ ਕੇ ਭਰੋ")}
    </button>
    <small>{t("Speak for up to 20 seconds. Review the fields before saving.","20 सेकंड तक बोलें। सहेजने से पहले जानकारी जाँचें।","20 ਸਕਿੰਟ ਤੱਕ ਬੋਲੋ। ਸੰਭਾਲਣ ਤੋਂ ਪਹਿਲਾਂ ਵੇਰਵੇ ਜਾਂਚੋ।")}</small>
    {error&&<p className="alert" role="alert">{error}</p>}
    {transcript&&<div role="status"><p>{transcript}</p><small>{filled?t("Check the filled fields before saving.","सहेजने से पहले भरी जानकारी जाँचें।","ਸੰਭਾਲਣ ਤੋਂ ਪਹਿਲਾਂ ਭਰੇ ਵੇਰਵੇ ਜਾਂਚੋ।"):t("Enter the details below using this transcript.","इस लिखे हुए पाठ से नीचे जानकारी भरें।","ਇਸ ਲਿਖਤ ਤੋਂ ਹੇਠਾਂ ਵੇਰਵੇ ਭਰੋ।")}</small></div>}
  </div>;
}
