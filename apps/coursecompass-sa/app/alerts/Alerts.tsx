"use client";
import Link from "next/link";
import {useState,useEffect,useRef} from "react";
import {categories,deadline,headings,link,localTime,offsets,offsetText,type Snapshot,type View} from "@/lib/alerts/model";
type Send=(body:Record<string,unknown>)=>Promise<void>;
const hh=(n:number)=>String(n).padStart(2,"0")+":00";
function Inbox({d,send,digest}:{d:Snapshot;send:Send;digest:boolean}){
  const [unread,filter]=useState(false);
  const items=d.items.filter(n=>!unread||!n.read);
  const groups=new Map<string,typeof items>();
  for(const n of items){
    const day=digest?new Date(n.created).toLocaleDateString("en-GB",{timeZone:"Africa/Johannesburg",dateStyle:"long"}):"Latest notices";
    if(!groups.has(day))groups.set(day,[]);
    groups.get(day)!.push(n);
  }
  return <section><div className="al-row"><h2>{digest?"Changes by day":"Your inbox"}</h2>
    <button type="button" aria-pressed={unread} onClick={()=>filter(!unread)}>Unread only</button></div>
    <p>Latest 100 notices · {d.items.filter(n=>!n.read).length} unread · South African time</p>
    {!items.length&&<p role="status">{unread?"No unread notices. Turn off Unread only to see everything.":"No notices yet. Your subscriptions stay here even when nothing changes."}</p>}
    {[...groups].map(([day,rows])=><div key={day}><h3>{day}</h3>{rows.map(n=>{
      const e=n.detail;
      return <article key={n.id}><small>{n.read?"Read":"Unread"} · {localTime(n.created)}</small>
        <h3>{e?.type==="change"?"Verified change · "+e.current.title:n.title}</h3>
        {n.stale&&<p className="al-warn">Earlier notice · The source is stale, changed or no longer current. Verify before using it.</p>}
        {e&&<><p>{e.current.provider} · {e.current.scope} · {e.current.intake}</p>
          <p>{e.why}</p>{e.current.close&&<p>Closing date at the time · {deadline(e.current)}</p>}
          <p><a href={e.current.source} rel="noreferrer" target="_blank">Official source</a> · Checked {e.current.checked}</p></>}
        <a href={n.href}>View record</a>
        <div className="al-row">{!n.read&&<button onClick={()=>send({action:"read",id:n.id})}>Mark read</button>}
          <button onClick={()=>send({action:"dismiss",id:n.id})}>Dismiss</button></div>
      </article>;
    })}</div>)}
  </section>;
}
function Controls({d,mode,send,tabs}:{d:Snapshot;mode:View;send:Send;tabs:View[]}){
  const rules=d.rules.filter(r=>mode==="inbox"||mode===r.kind);
  return <section><h2>Subscriptions</h2>
    {mode==="inbox"&&<><p><Link href="/bursaries">Add a Free funding watch</Link></p>
      {d.free.map(w=><article key={w.id}><small>Free · {w.enabled?"Active":"Paused"}</small>
        <h3>{Object.entries(w.filters).map(([k,v])=>k+" · "+v.replaceAll("_"," ")).join(", ")||"All eligible funding"}</h3>
        <button onClick={()=>send({action:w.enabled?"pause":"resume",free:true,id:w.id})}>{w.enabled?"Pause":"Resume"}</button>
        <button onClick={()=>send({action:"remove",free:true,id:w.id})}>Unsubscribe</button></article>)}</>}
    {rules.map(r=>{
      const pick=r.selector,choice=d.choices.find(c=>c.key===pick.target);
      const eligible=tabs.includes(r.kind);
      const toggle=(action:string)=>send({action,id:r.id,revision:r.revision,free:false});
      return <article key={r.id}><small>{headings[r.kind]} · {!r.enabled?"Paused":eligible?"Saved":"Access inactive"}</small>
        <h3>{r.kind==="searches"?[categories[pick.category!],pick.q].filter(Boolean).join(" · "):r.kind==="reminders"?
          (choice?choice.title+" · "+choice.close:"Closing date unavailable")+" · "+offsetText(pick.offset!):"My supported shortlist"}</h3>
        {r.checked&&<p>Last processed · {localTime(r.checked)}</p>}
        {(eligible||r.enabled)&&<button onClick={()=>toggle(r.enabled?"pause":"resume")}>{r.enabled?"Pause":"Resume"}</button>}
        <button onClick={()=>toggle("remove")}>Unsubscribe</button>
      </article>;
    })}
    {!rules.length&&!(mode==="inbox"&&d.free.length)&&<p>No subscriptions here yet.</p>}
    <p>Resuming starts from the latest reviewed version. Paused changes are skipped.</p>
  </section>;
}
export default function Alerts({mode,owner,tabs}:{mode:View;owner:string;tabs:View[]}){
  const [d,set]=useState<Snapshot|null>(null),[error,fail]=useState(""),[message,note]=useState(""),[busy,working]=useState(false);
  const [reload,refresh]=useState(0),box=useRef<HTMLDivElement>(null),serial=useRef(0);
  const endpoint="/api/v1/me/alerts/"+mode;
  useEffect(()=>{
    const requestIndex=serial;
    function hide(){++serial.current;if(box.current)box.current.hidden=true;}
    async function load(){
      if(document.hidden){hide();return;}
      const seq=++serial.current;
      try{
        const res=await fetch(endpoint,{headers:{"x-alert-owner":owner},cache:"no-store",signal:AbortSignal.timeout(15000)});
        const body=await res.json();
        if(seq!==serial.current||document.hidden)return;
        if(!res.ok||body.data?.owner!==owner){set(null);fail(body.error?.message??"Session changed. Reopen alerts.");return;}
        set(body.data);fail("");if(box.current)box.current.hidden=false;
      }catch{if(seq===serial.current){set(null);fail("Could not load your alerts. Check your connection.");}}
    }
    function resume(e:PageTransitionEvent){if(e.persisted)void load();}
    void load();document.addEventListener("visibilitychange",load);window.addEventListener("pagehide",hide);window.addEventListener("pageshow",resume);
    return ()=>{++requestIndex.current;document.removeEventListener("visibilitychange",load);window.removeEventListener("pagehide",hide);window.removeEventListener("pageshow",resume);};
  },[reload,endpoint,owner]);
  const send:Send=async value=>{
    if(busy||!d||d.simulation)return;
    const seq=serial.current;
    working(true);note("");fail("");
    try{
      const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","x-alert-owner":owner},body:JSON.stringify(value),signal:AbortSignal.timeout(15000)});
      const body=await res.json();
      if(seq!==serial.current||document.hidden)return;
      if(!res.ok){
        if(res.status===401||res.status===403||body.error?.code==="ACCOUNT_CHANGED")set(null);
        fail(body.error?.message??"Please check these settings.");return;
      }
      note(body.data.subscribed?"Saved · "+body.data.matched+" current matches. Future changes require a verified run.":"Updated your alerts.");
      refresh(v=>v+1);
    }catch{fail("Could not confirm the change. Reload to check before trying again.");}
    finally{working(false);}
  };
  return <div data-alerts={mode}>
    {error&&<p role="alert" className="al-warn">{error} <button onClick={()=>refresh(n=>n+1)}>Retry</button> <a href={link(mode)}>Reopen</a></p>}
    <div role="status">{busy?"Saving…":message||(!d&&!error?"Checking your alerts…":"")}</div>
    <div ref={box}>{d&&<>
      {d.simulation&&<p className="al-warn">Read-only inspection. Private alerts are hidden and changes are disabled.</p>}
      <fieldset disabled={busy||d.simulation} className={mode==="digest"?"":"al-grid"}>
        <div>{(mode==="digest"||mode==="inbox")&&<Inbox d={d} send={send} digest={mode==="digest"}/>}
          {mode==="searches"&&<section><h2>Save a search</h2><p>Watch for newly reviewed matches and changes. Choose a category or enter a keyword. Leave out private details.</p>
            <form onSubmit={e=>{e.preventDefault();const p=new FormData(e.currentTarget);void send({action:mode,q:p.get("q"),category:p.get("category")});}}>
              <label>Catalogue<select name="category">{Object.entries(categories).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
              <label>Field, place or provider<input name="q" placeholder="e.g. engineering" maxLength={90}/></label>
              <button className="primary">Save search</button></form></section>}
          {mode==="shortlist"&&<section><h2>Monitor my shortlist</h2>
            <p>{d.tracked} supported records from your saved courses, course and funding trackers, and saved calendar dates.</p>
            <p>Watch for changes to a closing date, published APS or programme details. Only reviewed values can trigger a notice.</p>
            {!d.rules.some(r=>r.kind===mode)&&<button className="primary" onClick={()=>send({action:mode})}>Follow my shortlist</button>}
            <p><a href="/dashboard?view=saved">Review saved choices</a></p></section>}
          {mode==="reminders"&&<section><h2>Choose a closing date</h2>
            <p>Offsets use South African calendar days. A reviewed new date replaces the previous one. Elapsed dates are skipped.</p>
            {!d.choices.length?<p>No supported closing dates. <a href="/application-deadlines">Check public dates</a></p>:
            <form onSubmit={e=>{e.preventDefault();const p=new FormData(e.currentTarget);void send({action:mode,target:p.get("target"),offset:Number(p.get("offset"))});}}>
              <label>Verified deadline<select required name="target" defaultValue=""><option value="" disabled>Choose a deadline</option>
                {d.choices.map(c=><option key={c.key} value={c.key}>{c.close} · {c.title}</option>)}</select></label>
              <label>Remind me<select name="offset" defaultValue="7">{offsets.map(n=><option value={n} key={n}>{offsetText(n)}</option>)}</select></label>
              <button className="primary">Save reminder</button></form>}</section>}
          {mode==="inbox"&&<section><h2>Quiet hours</h2><p>Pause all notices between these hours in SAST. Equal times turn this off. A later run rechecks what is still current.</p>
            <form key={d.hours.start+"-"+d.hours.end} onSubmit={e=>{e.preventDefault();const p=new FormData(e.currentTarget);void send({action:"hours",start:Number(p.get("start")),end:Number(p.get("end"))});}}>
              <div className="al-row">{(["start","end"] as const).map(k=><label key={k}>{k==="start"?"From":"Until"}<select name={k} defaultValue={d.hours[k]}>
                {Array.from({length:24},(_,n)=><option key={n} value={n}>{hh(n)}</option>)}</select></label>)}</div>
              <button className="primary">Save quiet hours</button></form></section>}
        </div>
        {mode!=="digest"&&<Controls d={d} mode={mode} tabs={tabs} send={send}/>}
      </fieldset>
      <p>{d.stale} catalogue records withheld because sources are stale, unavailable or need review. Absence of an alert does not confirm a deadline.</p>
    </>}</div>
  </div>;
}
