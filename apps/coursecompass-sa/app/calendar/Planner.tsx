"use client";
import {useEffect,useRef,useState} from "react";
import {ChevronLeft,ChevronRight,Download} from "lucide-react";
import {categories} from "@/lib/deadlines/model";
import {dayText,disposition,eventStamp,pathFor,timeText,type Deadline,type Mode,type Snapshot,type Task} from "@/lib/calendar/model";

type Action=(value:Record<string,unknown>)=>Promise<boolean>;
type Panel={data:Snapshot;act:Action;busy:boolean};
function Month({today,counts,day,choose}:{today:string;counts:Map<string,number>;day:string;choose:(s:string)=>void}){
  const [start,setStart]=useState((day||today).slice(0,7));
  const base=new Date(start+"-01T12:00:00Z");
  const label=base.toLocaleDateString("en-ZA",{month:"long",year:"numeric",timeZone:"UTC"});
  const offset=(base.getUTCDay()+6)%7;
  const length=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()+1,0)).getUTCDate();
  function step(n:number){base.setUTCMonth(base.getUTCMonth()+n);setStart(base.toISOString().slice(0,7));choose("");}
  return <section className="cal-panel cal-month" aria-label="Monthly calendar">
    <div className="cal-row"><button aria-label="Previous month" onClick={()=>step(-1)}><ChevronLeft size={18}/></button>
      <h2 aria-live="polite">{label}</h2><button aria-label="Next month" onClick={()=>step(1)}><ChevronRight size={18}/></button></div>
    <div className="cal-grid">
      {["Mo","Tu","We","Th","Fr","Sa","Su"].map(s=><span key={s}>{s}</span>)}
      {Array.from({length:offset},(_,i)=><span aria-hidden key={i}/>)}
      {Array.from({length},(_,i)=>{
        const value=start+"-"+String(i+1).padStart(2,"0"),count=counts.get(value)??0;
        return <button key={value} aria-pressed={day===value} aria-current={today===value?"date":undefined}
          aria-label={dayText(value)+", "+count+(count===1?" item":" items")} onClick={()=>choose(day===value?"":value)}>
          {i+1}{count>0&&<b aria-hidden>{count}</b>}</button>;
      })}
    </div>
    <p>Numbers below dates count matching items. Select a day to filter the agenda.</p>
    <div className="cal-row"><button onClick={()=>{setStart(today.slice(0,7));choose(today);}}>Today</button>
      <button onClick={()=>choose("")}>All dates</button></div>
  </section>;
}

function EventLine({event:e}:{event:Deadline}){
  return <div className="cal-event"><span>{categories[e.category]} · {e.intake} · {e.boundary} {dayText(e.date)} · {timeText(e)}</span>
    <h3>{e.title}</h3><p>{e.provider} · {e.applicant}</p>
    <a href={e.source} rel="noreferrer" target="_blank">Official source</a> <small>Checked {dayText(e.checked)}</small></div>;
}
function Notices({data,act,busy,editable}:{editable:boolean}&Panel){
  return <>{data.changes.map(c=><div key={c.prior.key} className="cal-warning">
    <strong>{c.reason} · {c.prior.title}</strong>
    <p>{c.prior.boundary} · Previously {dayText(c.prior.date)} · {timeText(c.prior)}
    {c.current?" → "+dayText(c.current.date)+" · "+timeText(c.current):". Not available for export."}</p>
    <a href={c.current?.source??c.prior.source} target="_blank" rel="noreferrer">Check provider</a>
    {editable&&<button disabled={busy} onClick={()=>act(c.current?{action:"pin",key:c.current.key,stamp:eventStamp(c.current)}:{action:"unpin",key:c.prior.key})}>
      {c.current?"Accept updated date":"Remove saved date"}</button>}
  </div>)}</>;
}

function Events({data,act,busy,mode,target}:{mode:Mode;target:string}&Panel){
  const exporting=mode==="export";
  const [focus,setFocus]=useState(target),[day,choose]=useState(""),[filter,setFilter]=useState("all"),[query,search]=useState("");
  const [selected,pick]=useState<Record<string,string>>({});
  const pinned=(e:Deadline)=>data.pins.some(p=>p.key===e.key);
  const tracked=(e:Deadline)=>data.records.some(r=>r.target===e.target);
  const match=(text:string)=>text.toLowerCase().includes(query.trim().toLowerCase());
  const dates=data.events.filter(e=>(!focus||focus===e.target)&&match([e.title,e.provider,e.applicant,e.intake].join(" "))&&
    (filter==="all"||filter===e.category||filter==="mine"&&(pinned(e)||tracked(e))));
  const tasks=exporting||focus||!["all","mine","task"].includes(filter)?[]:data.tasks.filter(t=>match(t.title));
  const entries=[
    ...dates.map(e=>({day:e.date,key:e.key,body:<article className="cal-panel" key={e.key}>
      <EventLine event={e}/>{tracked(e)&&<strong>In your tracker</strong>}
      {exporting?<label className="cal-check"><input type="checkbox" disabled={busy} checked={selected[e.key]===eventStamp(e)}
        onChange={ev=>{const next={...selected};if(ev.target.checked)next[e.key]=eventStamp(e);else delete next[e.key];pick(next);}}/>
        Select {e.boundary.toLowerCase()} · {e.title} · {e.applicant}</label>:
        <button disabled={busy} aria-pressed={pinned(e)} onClick={()=>act(pinned(e)?{action:"unpin",key:e.key}:{action:"pin",key:e.key,stamp:eventStamp(e)})}>
          {pinned(e)?"Remove saved date":"Save date"}</button>}
    </article>})),
    ...tasks.flatMap(t=>[t.due,...(t.follow&&!t.done?[t.follow]:[])].map((d,i)=>({day:d,key:t.id+i,body:
      <article className="cal-panel cal-private" key={t.id+i}><span>{i?"Follow-up":"Private task"} · {dayText(d)} · {t.priority}</span>
        <h3>{t.title}</h3><p>{disposition({...t,due:d},data.today)}</p><a href="#my-tasks">Manage tasks</a></article>})))
  ].sort((a,b)=>a.day.localeCompare(b.day));
  const counts=new Map<string,number>();
  for(const e of entries)counts.set(e.day,(counts.get(e.day)??0)+1);
  const shown=entries.filter(e=>!day||e.day===day);
  function reset(){search("");setFocus("");choose("");setFilter("all");}
  const chosen=data.events.filter(e=>selected[e.key]===eventStamp(e)).map(e=>({key:e.key,stamp:eventStamp(e)}));
  return <>
    <Notices data={data} act={act} busy={busy} editable={!exporting}/>
    <div className="cal-tools">
      <label>Find a date<input type="search" value={query} placeholder="Course or provider" onChange={e=>search(e.target.value)}/></label>
      <label>Show<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All items</option>
        <option value="mine">{exporting?"Saved dates":"Saved, tracked and private"}</option>
        {!exporting&&<option value="task">Private tasks</option>}{Object.entries(categories).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
      <button onClick={reset}>Clear filters</button>
    </div>
    {focus&&<p>Showing your linked deadline. <button onClick={reset}>Show all dates</button></p>}
    <div className="cal-layout"><div>
      {exporting?<section className="cal-panel"><Download size={24} aria-hidden/><h2>One-off download</h2>
        <p>Select individual provider dates. The file excludes tasks, notes, marks, personal details and references. It won’t sync changes.</p>
        <p>All-day entries have no confirmed time. Calendar apps display timed entries in their local zone.</p>
        <p role="status">{chosen.length} selected across filters</p>
        {chosen.length>0&&<ul>{chosen.map(c=><li key={c.key}>{data.events.find(e=>e.key===c.key)?.title} · {dayText(data.events.find(e=>e.key===c.key)!.date)}</li>)}</ul>}
        <button className="cal-main" disabled={!chosen.length||busy} onClick={()=>act({action:"export",selected:chosen})}>Download ICS</button>
        <button disabled={!chosen.length} onClick={()=>pick({})}>Clear selection</button>
      </section>:<Month today={data.today} day={day} choose={choose} counts={counts}/>}
      {!exporting&&<p><a href="#my-tasks">Add a private task</a> · <a href="/application-deadlines">All provider notices</a></p>}
    </div>
    <section aria-label="Agenda"><div className="cal-row"><h2>{exporting?"Verified dates":"Agenda"}{day?" · "+dayText(day):""}</h2>
      <small role="status">{shown.length} {shown.length===1?"item":"items"}</small></div>
      {!shown.length&&<div className="cal-panel"><p>No matching items. Try a different date or provider.</p><button onClick={reset}>Show all</button></div>}
      {shown.map(e=>e.body)}
    </section></div>
  </>;
}

function Lists({data,act,busy}:Panel){
  const [selected,select]=useState("");
  const g=data.groups.find(x=>x.key===selected)??data.groups[0];
  if(!g)return <p>No current provider checklist has been verified. <a href="/application-deadlines">Check public sources</a></p>;
  const missing=g.items.filter(i=>!i.done&&!i.conditional);
  return <section className="cal-panel">
    <label>Provider and intake<select value={g.key} onChange={e=>select(e.target.value)}>
      {data.groups.map(x=><option key={x.key} value={x.key}>{x.provider} · {x.name} · {x.intake} · {x.applicant}</option>)}</select></label>
    <h2>{g.name}</h2><p>{g.provider} · {g.intake} · {g.applicant}</p>
    <p role="status"><strong>{missing.length} unchecked</strong> · Check conditional items separately. This list may be incomplete. Verify it with the provider.</p>
    {g.items.map(i=><div className="cal-item" key={i.key}>
      <label className="cal-check"><input type="checkbox" disabled={busy} checked={i.done} onChange={()=>act({action:"check",key:i.key,done:!i.done})}/>{i.label}</label>
      <small>{i.done?"Ready":i.conditional?"If applicable":"Missing or unchecked"} · <a href={i.source} rel="noreferrer" target="_blank">Requirement source</a> · Checked {dayText(i.checked)}</small>
    </div>)}
    <p>Ticks are saved per intake. Your Free tracker stays separate. Do not upload documents here.</p>
  </section>;
}

const draft=(day:string):Task=>({title:"",due:day,priority:"Normal",note:"",done:false,follow:"",link:"",id:""});
function Tasks({data,act,busy,mode,timeline}:Panel&{mode:Mode;timeline:boolean}){
  const [form,set]=useState(()=>draft(data.today));
  const title=useRef<HTMLInputElement>(null);
  const links=[...data.records.map(r=>({key:r.id,label:r.kind+" · "+r.label})),...data.events.map(e=>({key:e.key,label:e.title+" · "+e.boundary+" · "+e.intake}))];
  const linked=(v:string)=>links.find(l=>l.key===v)?.label??"Saved link · check original plan";
  const advanced=mode==="timeline";
  return <section id="my-tasks">
    <div className="cal-row"><h2>Private next actions</h2>{timeline&&!advanced&&<a href={pathFor("timeline")}>Plan follow-ups</a>}</div>
    <div className="cal-layout">
      <form className="cal-panel" onSubmit={async e=>{
        e.preventDefault();
        const ok=await act({action:"task",title:form.title,due:form.due,priority:form.priority,note:form.note,link:form.link,
          ...(advanced?{follow:form.follow}:{}),...(form.id?{id:form.id}:{})});
        if(ok)set(draft(data.today));
      }}>
        <label>Next action<input ref={title} value={form.title} onChange={e=>set({...form,title:e.target.value})} maxLength={140} required placeholder="Request a transcript"/></label>
        <label>Due date<input required type="date" value={form.due} onChange={e=>set({...form,due:e.target.value})}/></label>
        {advanced&&<label>Follow-up date (optional)<input type="date" value={form.follow} onChange={e=>set({...form,follow:e.target.value})}/></label>}
        <label>Priority<select value={form.priority} onChange={e=>set({...form,priority:e.target.value as Task["priority"]})}>{["High","Normal","Low"].map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Link to an application{data.events.length?" or date":""}<select value={form.link} onChange={e=>set({...form,link:e.target.value})}><option value="">Independent task</option>
          {form.link&&!links.some(l=>l.key===form.link)&&<option value={form.link}>{linked(form.link)}</option>}
          {links.map(l=><option value={l.key} key={l.key}>{l.label}</option>)}</select></label>
        <label>Private note (optional)<textarea value={form.note} maxLength={600} onChange={e=>set({...form,note:e.target.value})} placeholder="Leave out ID and reference numbers"/></label>
        <button className="cal-main" disabled={busy||!form.title.trim()}>{form.id?"Save changes":"Add task"}</button>
        {form.id&&<button type="button" onClick={()=>set(draft(data.today))}>Cancel edit</button>}
      </form>
      <div>{!data.tasks.length&&<p>No private tasks yet. Add an action to get started.</p>}
        {data.tasks.map(t=><article className="cal-panel cal-private" key={t.id}>
          <span>{disposition(t,data.today)} · {t.priority} · {dayText(t.due)}</span><h3>{t.title}</h3>
          {t.link&&<p>{linked(t.link)}</p>}
          {t.follow&&<p>Follow-up · {dayText(t.follow)} · {disposition({...t,due:t.follow},data.today)}</p>}
          {t.note&&<p><strong>Private note</strong> · {t.note}</p>}
          <button disabled={busy} onClick={()=>act({action:"done",id:t.id,done:!t.done})}>{t.done?"Reopen":"Mark complete"}</button>
          <button disabled={busy} onClick={()=>{set(t);title.current?.focus();}}>Edit task</button>
        </article>)}
      </div>
    </div>
    {advanced&&<div className="cal-panel"><h2>Tracker activity</h2>
      <p>Latest recorded change per application. These are personal records. A portal visit does not prove submission.</p>
      {!data.records.length&&<p>No applications tracked yet. <a href="/dashboard?view=applications">Track an application</a></p>}
      {data.records.map(r=><div className="cal-item" key={r.id}><strong>{r.label}</strong><p>{r.kind} · {r.when?dayText(r.when):"Date unknown"} · {r.status}</p>
        <button disabled={busy} onClick={()=>{set({...draft(data.today),link:r.id});title.current?.focus();}}>Set next action</button></div>)}
    </div>}
  </section>;
}

export function Planner({mode,owner,target,timeline}:{mode:Mode;owner:string;target:string;timeline:boolean}){
  const [data,setData]=useState<Snapshot|null>(null),[busy,setBusy]=useState(false);
  const [error,fail]=useState(""),[message,notify]=useState("");
  const [refresh,reload]=useState(0);
  const endpoint="/api/v1/me/calendar/"+mode;
  const box=useRef<HTMLDivElement>(null);
  const serial=useRef(0);
  // Never put application data in device storage. Hide the previous view while checking a returning tab.
  useEffect(()=>{
    let alive=true;
    async function read(){
      const id=++serial.current;
      try{
        const response=await fetch(endpoint,{cache:"no-store",headers:{"x-calendar-owner":owner},signal:AbortSignal.timeout(15000)});
        const body=await response.json();
        if(!alive||id!==serial.current||document.hidden)return;
        if(!response.ok||body.data?.owner!==owner){
          setData(null);fail(body.error?.message??"Session changed. Reopen the page.");return;
        }
        fail("");setData(body.data);
        if(box.current)box.current.hidden=false;
      }catch{
        if(alive&&id===serial.current){setData(null);fail("Couldn’t load the plan. Check your connection and retry.");}
      }
    }
    function recheck(){
      if(document.hidden){++serial.current;if(box.current)box.current.hidden=true;return;}
      void read();
    }
    function resume(e:PageTransitionEvent){if(e.persisted){hide();recheck();}}
    function hide(){++serial.current;if(box.current)box.current.hidden=true;}
    void read();
    document.addEventListener("visibilitychange",recheck);window.addEventListener("pageshow",resume);window.addEventListener("pagehide",hide);
    return ()=>{alive=false;document.removeEventListener("visibilitychange",recheck);window.removeEventListener("pageshow",resume);window.removeEventListener("pagehide",hide);};
  },[endpoint,owner,refresh]);

  const act:Action=async value=>{
    if(!data||busy||data.simulation)return false;
    setBusy(true);notify("");fail("");
    const file=value.action==="export",id=serial.current;
    try{
      const res=await fetch(endpoint,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json","x-calendar-owner":owner},
        body:JSON.stringify(file?value:{...value,version:data.version}),signal:AbortSignal.timeout(15000)});
      if(id!==serial.current||document.hidden)return false;
      if(!res.ok){
        const body=await res.json();
        if([401,403].includes(res.status)||body.error?.code==="ACCOUNT_CHANGED")setData(null);
        fail(body.error?.message??"Request unsuccessful. Reload and try again.");return false;
      }
      if(file){
        if(!res.headers.get("content-type")?.startsWith("text/calendar"))throw Error();
        const blob=await res.blob();
        if(id!==serial.current||document.hidden)return false;
        const url=URL.createObjectURL(blob),a=document.createElement("a");
        a.href=url;a.download="coursecompass-dates.ics";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
        notify("ICS download requested. This file does not sync.");return true;
      }
      notify("Saved to your private plan.");reload(v=>v+1);return true;
    }catch{fail("Couldn’t confirm that action. Reload to check before retrying.");return false;}
    finally{setBusy(false);}
  };
  const panel={act,busy:busy||!!data?.simulation};
  return <div data-planner={mode}>
    {error&&<div className="cal-warning" role="alert">{error} <button onClick={()=>{fail("");reload(v=>v+1);}}>Retry</button> <a href={pathFor(mode)}>Reopen</a></div>}
    {!data&&!error&&<p role="status">Checking your plan…</p>}
    {data?.simulation&&<p className="cal-warning">Read-only preview. Personal activity is hidden. Saving and downloads are disabled.</p>}
    <div role="status" className="cal-message">{busy?"Working…":message}</div>
    <div ref={box}>
      {data&&<>
        {(mode==="agenda"||mode==="export")&&<Events data={data} {...panel} mode={mode} target={target}/>}
        {mode==="checklists"&&<Lists data={data} {...panel}/>}
        {(mode==="agenda"||mode==="timeline"||mode==="tasks")&&<Tasks data={data} {...panel} mode={mode} timeline={timeline}/>}
      </>}
    </div>
  </div>;
}
