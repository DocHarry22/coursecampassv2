"use client";
import {useEffect,useState} from "react";
import {modes,type Mode} from "@/lib/access/policy";
const name=(mode:Mode)=>mode==="inspection"?"Full administrative inspection":mode[0].toUpperCase()+mode.slice(1);
export function PreviewButton({mode,href,children,draft}:{draft?:number;mode:Mode|"exit";href:string;children:React.ReactNode}){
  const [error,setError]=useState(false),[busy,setBusy]=useState(false);
  return <><button type="button" disabled={busy} className="pa-action" onClick={async()=>{
    setBusy(true);
    try{
      const r=await fetch("/api/plan-preview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,draft})});
      if(!r.ok)throw Error();
      if ("BroadcastChannel" in window) {
        const channel=new BroadcastChannel("cc-plan-preview");
        channel.postMessage("refresh");
        channel.close();
      }
      location.assign(href);
    }catch{setError(true);setBusy(false);}
  }}>{busy?"Switching…":children}</button>{error&&<span role="alert">Could not switch. Reload and try again.</span>}</>;
}
export function ModePicker({mode,onChange}:{mode:Mode;onChange:(m:Mode)=>void}){
  return <select aria-label="Preview as" value={mode} onChange={e=>onChange(e.target.value as Mode)}>
    {modes.map(m=><option key={m} value={m}>{name(m)}</option>)}</select>;
}
export function PreviewBanner({mode,version}:{mode:Mode|"expired";version?:string}){
  useEffect(()=>{
    const stop=(e:MouseEvent)=>{
      const link=(e.target as Element)?.closest?.("a");
      if(link && (link.origin!==location.origin || /^\/(sign(in|out)-with-chatgpt|signup)/.test(link.pathname)))e.preventDefault();
    };
    const channel="BroadcastChannel" in window ? new BroadcastChannel("cc-plan-preview") : null;
    if(channel)channel.onmessage=()=>location.reload();
    const restore=(e:PageTransitionEvent)=>{if(e.persisted)location.reload();};
    window.addEventListener("pageshow",restore);
    document.addEventListener("click",stop,true);
    const timer=setTimeout(()=>location.reload(),15*60000);
    return ()=>{channel?.close();window.removeEventListener("pageshow",restore);clearTimeout(timer);document.removeEventListener("click",stop,true);};
  },[]);
  return <aside className="pa-banner"><span>Administrator preview · {mode==="expired"?"Session ended":name(mode)} · {version?"Draft #"+version.split(".").at(-1)+" · ":""}Synthetic data, read only</span>
    <PreviewButton mode="exit" href="/admin/plans">Change plan</PreviewButton>
    <PreviewButton mode="exit" href="/admin">Exit preview</PreviewButton></aside>;
}
