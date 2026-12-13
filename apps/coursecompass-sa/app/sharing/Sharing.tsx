"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {CheckCircle2,Clock3,LockKeyhole,BookOpen} from "lucide-react";
import {fields,durations,reviewCode,dateLabel,limits,type Screen,type Data,type Field,type Snapshot,type Options,type Preview} from "@/lib/sharing/model";

async function request<T>(screen:Screen,payload?:object):Promise<T>{
  const r=await fetch("/api/v1/me/sharing/"+screen,{cache:"no-store",signal:AbortSignal.timeout(9000),
    ...(payload?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}:{})});
  const b=await r.json();
  if(!r.ok||b.data?.simulation)throw Error(b.error?.message??"Your session has changed. Reopen your account.");
  return b.data;
}
const message=(e:unknown)=>e instanceof Error&&e.name==="Error"?e.message:"Connection unavailable. Reload to check whether your last action was saved.";
function toggle<T>(list:T[],value:T){return list.includes(value)?list.filter(x=>x!==value):[...list,value];}
export function CopyView({snapshot}:{snapshot:Snapshot}){
  return <div className="sr-copy">
    <div className="sr-tag"><LockKeyhole size={16} aria-hidden/>Read-only copy{snapshot.purpose?" · "+snapshot.purpose:""}</div>
    {snapshot.courses.map((c,i)=><article key={i}><BookOpen size={20} aria-hidden/><div>
      <h3>{c.course}</h3><p>{c.institution}</p>
      {(c.campus||c.intake)&&<p>{[c.campus,c.intake&&c.intake+" intake"].filter(Boolean).join(" · ")}</p>}
      {c.source&&<a href={c.source} target="_blank" rel="noreferrer noopener">Official course source</a>}
    </div></article>)}
  </div>;
}

function Create({data}:{data:Data}){
  const [planId,pick]=useState(""),[choices,setChoices]=useState<string[]>([]),[extras,setExtras]=useState<Field[]>([]);
  const [hours,setHours]=useState<Options["hours"]>(24),[preview,setPreview]=useState<Preview|null>(null);
  const [code,setCode]=useState(""),[consent,confirm]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(""),[sent,finish]=useState(false);
  const focus=useRef<HTMLHeadingElement>(null),plan=data.plans?.find(p=>p.id===planId);
  useEffect(()=>{if(preview||sent)focus.current?.focus();},[preview,sent]);
  function reset(){setPreview(null);confirm(false);fail("");setCode("");}
  async function send(action:"preview"|"approve"){
    if(!plan||busy)return;
    const payload={action,planId,revision:plan.revision,choices,fields:extras,hours,account:data.account};
    wait(true);fail("");
    try{
      if(action==="preview"){reset();setPreview(await request<Preview>("create",payload));}
      else if(consent&&preview?.proof){
        await request("create",{...payload,code,proof:preview.proof,consent});
        reset();finish(true);
      }
    }catch(e){fail(message(e));confirm(false);}
    finally{wait(false);}
  }
  if(sent)return <section className="sr-box" role="status"><h2 ref={focus} tabIndex={-1}><CheckCircle2 size={22} aria-hidden/> Your copy is ready</h2>
    <p>Only the account that created the code can read it under Plans shared with me. No message was sent.</p>
    <Link className="sr-action" href="/sharing/manage">Manage my shares</Link></section>;
  if(!data.plans?.length)return <section className="sr-box"><h2>Save a plan first</h2><p>Your Free shortlist stays separate. Choose at least one course and save a planning scenario to start a review.</p>
    <Link href="/scenarios/plans">Open saved plans</Link></section>;
  return <div className="sr-grid">
    <section className="sr-box"><h2>Choose courses</h2>
      <fieldset disabled={busy}><legend>Saved plan</legend>
        {data.plans.map(p=><label className="sr-opt" key={p.id}><input type="radio" name="plan" checked={p.id===planId} onChange={()=>{reset();pick(p.id);setChoices([]);setExtras([]);}}/>
          <span>{p.name}<small>Version {p.revision} · Name stays private</small></span></label>)}
      </fieldset>
      {plan&&<><fieldset disabled={busy}><legend>Courses and institutions</legend>
        {plan.choices.map(c=><label className="sr-opt" key={c.id}><input type="checkbox" disabled={!c.available} checked={choices.includes(c.id)}
          onChange={()=>{reset();setChoices(toggle(choices,c.id));}}/><span>{c.name}{!c.available&&<small>No longer published</small>}</span></label>)}
      </fieldset>
      <fieldset disabled={busy}><legend>Optional details</legend>
        {(Object.keys(fields) as Field[]).map(k=><label key={k} className="sr-opt"><input type="checkbox" checked={extras.includes(k)}
          onChange={()=>{reset();setExtras(toggle(extras,k));}}/>{fields[k]}</label>)}
        <small>Only available official links appear. The purpose is your planning label.</small></fieldset>
      <fieldset disabled={busy}><legend>Access expires after</legend>
        <div className="sr-time">{([1,24,168] as const).map(n=><label key={n}><input name="expiry" type="radio" checked={n===hours} onChange={()=>{reset();setHours(n);}}/>{durations[n]}</label>)}</div>
      </fieldset></>}
      <button className="sr-action" disabled={busy||!choices.length} onClick={()=>send("preview")}>Preview recipient view</button>
      {!preview&&error&&<p role="alert">{error} <button onClick={()=>location.reload()}>Reload plans</button></p>}
    </section>
    <section className="sr-box"><h2 tabIndex={-1} ref={focus}>Recipient preview</h2>
      {!preview?<p>Select courses and preview the copy. Nothing is shared yet.</p>:<>
        <CopyView snapshot={preview.snapshot}/>
        <p><Clock3 size={17} aria-hidden/> {durations[hours]} from approval. Later edits to your plan stay private.</p>
      </>}
      {(!data.allowed||(preview&&!preview.proof))?<aside><strong>Owner-only preview</strong><p>Sharing requires a current, completed adult profile with storage permission. Under-18 profiles can only preview.</p><a href="/application-profile">Review my profile</a></aside>:
        preview?<form onSubmit={e=>{e.preventDefault();void send("approve");}} autoComplete="off">
          <p>Ask your parent or adviser to sign in and open <strong>Plans shared with me</strong>. Get their 15-minute review code privately and check the last four characters together.</p>
          <label className="sr-code">Recipient’s review code<input required value={code} maxLength={36} spellCheck={false} autoCapitalize="none" onChange={e=>{setCode(e.target.value.trim());confirm(false);fail("");}}/></label>
          {code&&<p>{reviewCode.safeParse(code).success?"Check code ending "+code.slice(-4):"Enter the complete 32-character code."}</p>}
          <label className="sr-opt"><input type="checkbox" checked={consent} disabled={busy||!reviewCode.safeParse(code).success} onChange={e=>confirm(e.target.checked)}/>
            I checked the recipient and approve only the copy shown above for {durations[hours].toLowerCase()}.</label>
          <button className="sr-action" disabled={!consent||busy}>Allow read-only access</button>
          {error&&<p role="alert">{error} <Link href="/sharing/manage">Check my shares</Link> · <button type="button" onClick={()=>location.reload()}>Start again</button></p>}
        </form>:<p>Only one signed-in account will have access. You can revoke it from My plan.</p>}
    </section>
  </div>;
}
function Manage({data,reload}:{data:Data;reload:()=>void}){
  const [error,fail]=useState(""),[busy,wait]=useState(false);
  async function revoke(id:string){
    wait(true);
    try{await request("manage",{account:data.account,action:"revoke",id});reload();}
    catch(e){fail(message(e));wait(false);}
  }
  return <section className="sr-box"><h2>My shared copies</h2>
    <p>{limits} Active copies appear first. Your account export includes the full history of retained copies.</p>
    {error&&<p role="alert">{error} <button onClick={reload}>Reload</button></p>}
    {!data.owned?.length&&<p role="status">You have no shared copies.</p>}
    <div className="sr-list">{data.owned?.map(item=><article key={item.id}>
      <strong>{item.state} · Code ending {item.codeEnd}</strong>
      <p>You own this copy · Created {dateLabel(item.createdAt)}</p>
      <p>Expiry · {dateLabel(item.expiresAt)}</p><CopyView snapshot={item.snapshot}/>
      {["Active","Access ended"].includes(item.state)&&<button disabled={busy} onClick={()=>revoke(item.id)}>Revoke access</button>}
    </article>)}</div>
  </section>;
}
function Reader({data,reload}:{data:Data;reload:()=>void}){
  const [code,show]=useState<{code:string;expiresAt:string}|null>(null),[error,fail]=useState(""),[busy,wait]=useState(false);
  async function change(action:"code"|"cancel"){
    wait(true);fail("");show(null);
    try{
      if(action==="code")show(await request("review",{action,account:data.account,consent:true}));
      else{await request("review",{action,account:data.account});reload();}
    }catch(e){fail(message(e));}
    finally{wait(false);}
  }
  const active=code&&code.expiresAt>data.now&&(code.expiresAt===data.codeExpiry||Date.parse(data.now)<=Date.parse(code.expiresAt)-900000);
  return <div className="sr-grid"><section className="sr-box"><h2>Read-only plans</h2>
    {!data.received?.length&&<p role="status">No plans are available. A copy may have expired or been revoked.</p>}
    {data.received?.map((item,i)=><article key={i} className="sr-item">
      <strong>Code ending {item.codeEnd}</strong><p>Expires {dateLabel(item.expiresAt)}</p>
      <CopyView snapshot={item.snapshot}/></article>)}
    <button onClick={reload}>Check for updates</button>
  </section>
  <section className="sr-box"><h2>Receive a plan</h2><p>Give a one-use code privately to the learner you want to hear from. It connects their chosen copy to this account. You cannot edit their plan.</p>
    {active&&code?<div role="status"><label className="sr-code">Your review code<input readOnly value={code.code} onFocus={e=>e.currentTarget.select()}/></label><p>Code ending {code.code.slice(-4)} · Expires {dateLabel(code.expiresAt)}</p></div>:
      data.codeExpiry&&<p>There is a pending code until {dateLabel(data.codeExpiry)}. Replace it if you no longer have it.</p>}
    <div className="sr-time"><button className="sr-action" disabled={busy} onClick={()=>change("code")}>{data.codeExpiry||active?"Replace code":"Create review code"}</button>
    {(data.codeExpiry||active)&&<button disabled={busy} onClick={()=>change("cancel")}>Cancel code</button>}</div>
    <p>Codes last 15 minutes. No email or invitation is sent.</p>{error&&<p role="alert">{error}</p>}
  </section></div>;
}

export function Sharing({screen}:{screen:Screen}){
  const [data,set]=useState<Data|null>(null),[error,fail]=useState(""),[version,retry]=useState(0);
  function reload(){set(null);fail("");retry(x=>x+1);}
  useEffect(()=>{
    let generation=0,poll=0,deadline=0;
    function hide(){
      generation++;window.clearTimeout(poll);window.clearTimeout(deadline);
      set(null);
    }
    async function load(){
      if(document.hidden)return hide();
      const seq=++generation,start=performance.now();
      window.clearTimeout(poll);
      try{
        const d=await request<Data>(screen);
        if(generation!==seq||document.hidden)return;
        window.clearTimeout(deadline);
        const remaining=Math.min(...(d.received??[]).map(s=>Date.parse(s.expiresAt)-Date.parse(d.now)))-(performance.now()-start);
        if(remaining<=0){hide();poll=window.setTimeout(load,250);return;}
        set(d);fail("");
        if(screen==="review"){
          poll=window.setTimeout(load,10000);
          // Clear a stale page even when a follow-up fetch hangs or an expiry falls between polls.
          deadline=window.setTimeout(()=>{hide();void load();},Math.min(remaining,20000));
        }
      }catch(e){if(seq===generation){hide();fail(message(e));}}
    }
    function visible(){
      if(document.hidden){
        if(screen!=="create")hide();
      }else void load();
    }
    function offline(){hide();fail("You’re offline. Reconnect to check access again.");}
    const timer=window.setTimeout(load,0);
    document.addEventListener("visibilitychange",visible);window.addEventListener("pagehide",hide);
    window.addEventListener("pageshow",visible);window.addEventListener("offline",offline);window.addEventListener("online",visible);
    return ()=>{generation++;window.clearTimeout(timer);window.clearTimeout(poll);window.clearTimeout(deadline);
      document.removeEventListener("visibilitychange",visible);window.removeEventListener("pagehide",hide);
      window.removeEventListener("pageshow",visible);window.removeEventListener("offline",offline);window.removeEventListener("online",visible);};
  },[screen,version]);
  if(error)return <p className="sr-box" role="alert">{error} <button onClick={reload}>Try again</button></p>;
  if(!data)return <p role="status" className="sr-box">Checking private access…</p>;
  return screen==="create"?<Create key={data.account} data={data}/>:screen==="manage"?<Manage data={data} reload={reload}/>:<Reader key={data.account} data={data} reload={reload}/>;
}
