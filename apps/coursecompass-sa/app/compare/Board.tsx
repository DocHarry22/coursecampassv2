"use client";
import {useEffect,useRef,useState} from "react";
import {Check,Pin,Plus,Search} from "lucide-react";
import {maxChoices,selectIds,type Choice,type Kind,type Selection,type Marks} from "@/lib/catalogue/comparison";
import {useTray} from "./Tray";
import {MarkForm} from "./MarkForm";
import {Results} from "./Results";

export function Board({kind,options,saved}:{kind:Kind;options:Choice[];saved:string[]}){
  const {ids,change,ready,storageFailed,access}=useTray()!;
  const [query,search]=useState(""),[mine,filter]=useState(false);
  const [picking,pick]=useState(""),[retry,reload]=useState(0);
  const [batch,show]=useState<{key:string;rows:Selection[]}|null>(null);
  const [error,warn]=useState(""),[marks,setMarks]=useState<Marks|null>(null);
  const input=useRef<HTMLInputElement>(null),title=useRef<HTMLHeadingElement>(null),results=useRef<HTMLHeadingElement>(null);
  const chosen=ids.flatMap(id=>options.filter(o=>o.id===id));
  const valid=chosen.map(o=>o.id), key=new URLSearchParams(valid.map(id=>["offer",id])).toString();
  const open=valid.length<2 || !!picking;
  const visible=options.filter(o=>(!mine||saved.includes(o.id)) &&
    query.toLowerCase().trim().split(/\s+/).every(w=>[o.name,o.institutionName,o.institutionId,o.campus,o.studyMode,o.intakeYear].join(" ").toLowerCase().includes(w)));
  const enough=valid.length>=2;
  const rows=batch?.key===key?batch.rows:null;
  useEffect(()=>{
    warn("");show(null);
    if(!enough)return;
    const abort=new AbortController();
    fetch("/api/v1/compare/"+kind+"?"+key,{cache:"no-store",signal:abort.signal})
      .then(async response=>{
        const payload=await response.json();
        if(abort.signal.aborted)return;
        if(!response.ok){warn(payload.error?.message??"Unable to load these courses.");return;}
        show({key,rows:payload.data.selected});
      }).catch(()=>{if(!abort.signal.aborted)warn("We couldn’t load the details. Check your connection and retry.");});
    return ()=>abort.abort();
  },[key,enough,kind,retry]);
  function focus(target:"picker"|"tray"|"result"){
    requestAnimationFrame(()=>{const node=target==="picker"?input.current:target==="tray"?title.current:results.current;
      node?.focus({preventScroll:true});node?.scrollIntoView({block:target==="tray"?"nearest":"start",behavior:"instant"});});
  }
  function choose(id:string){
    const next=selectIds(valid,id,picking && picking!=="add"?picking:undefined);
    change(next);pick("");
    if(next.length>=2){search("");filter(false);focus("tray");}
    else{search("");if(!saved.some(id=>!next.includes(id)))filter(false);focus("picker");}
  }
  function start(id:string){pick(id);search("");filter(false);focus("picker");}
  return <div data-comparison={kind}>
    <section className="cp-panel">
      <div className="cp-heading"><h2 tabIndex={-1} ref={title}>Your choices</h2><span role="status">{valid.length} of {maxChoices} selected</span></div>
      {storageFailed&&<p role="status">Tab storage unavailable. You can still compare on this page.</p>}
      {valid.length!==ids.length&&<p role="alert">A previous choice is no longer in the catalogue. <button onClick={()=>change(valid)}>Clear unavailable choices</button></p>}
      {!!chosen.length&&<div className="cp-selection">{chosen.map((o,i)=><article key={o.id} data-pinned={i===0}>
        <strong>{o.institutionId.toUpperCase()} · {o.campus} · {o.intakeYear}</strong>
        <p>{o.name}</p><div className="cp-actions">
          {i===0?<span className="cp-pin"><Pin aria-hidden size={15}/>Reference</span>:
            <button onClick={()=>{change([o.id,...valid.filter(x=>x!==o.id)]);focus("tray");}} aria-label={"Pin "+o.name+" at "+o.institutionName}>Pin</button>}
          <button onClick={()=>start(o.id)} aria-label={"Replace "+o.name+" at "+o.institutionName}>Replace</button>
          <button onClick={()=>{change(valid.filter(x=>x!==o.id));pick("");search("");filter(false);focus(valid.length===2?"picker":"tray");}} aria-label={"Remove "+o.name+" at "+o.institutionName}>Remove</button>
        </div>
      </article>)}</div>}
      {!open && valid.length<maxChoices&&<button className="cp-more" onClick={()=>start("add")}><Plus size={17} aria-hidden/>Add another course</button>}
      {open && <div className="cp-picker">
        <div className="cp-heading"><h3>{picking && picking!=="add"?"Replace "+chosen.find(o=>o.id===picking)?.name:
          valid.length===0?"Choose a reference course":valid.length===1?"Choose a second course":"Add a course"}</h3>
          {picking && <button onClick={()=>{pick("");focus("tray");}}>Cancel</button>}</div>
        <div className="cp-filters"><label><Search aria-hidden size={19}/><input ref={input} type="search" aria-label="Search courses, institutions or campuses" autoComplete="off" placeholder="Course, institution or campus" value={query} onChange={e=>search(e.target.value)}/></label>
          <button aria-pressed={mine} onClick={()=>filter(!mine)}>Saved choices ({saved.length})</button></div>
        <div className="cp-options" role="group" aria-label="Published intakes">
          {visible.map(o=><button type="button" key={o.id} disabled={!ready || valid.includes(o.id)} onClick={()=>choose(o.id)}>
            <span><strong>{o.name}</strong><span>{o.institutionName} · {o.campus} · {o.studyMode} · {o.intakeYear}</span></span>
            {valid.includes(o.id)?<Check size={20} aria-label="Selected"/>:<Plus size={20} aria-label="Add"/>}
          </button>)}
        </div>
        {!visible.length&&<p role="status">{!options.length?"No published intakes are available.":mine?"No matching saved intakes.":"No matching courses."} {options.length?<button onClick={()=>{filter(false);search("");focus("picker");}}>Show all courses</button>:<a href={"/compare/"+kind}>Retry catalogue</a>}</p>}
      </div>}
    </section>
    {kind==="courses" && <div hidden={!enough}><MarkForm preview={!access.storageKey} onApply={value=>{setMarks(value);if(value){show(null);reload(n=>n+1);focus("result");}}}/></div>}
    {enough && <section className="cp-results">
      <h2 tabIndex={-1} ref={results}>{kind==="courses"?"Course fit":"Campus and intake differences"}</h2>
      {error?<p role="alert">{error} <button onClick={()=>reload(n=>n+1)}>Retry</button> <a href={"/compare/"+kind}>Refresh choices</a></p>:
        rows?<Results kind={kind} rows={rows} marks={marks}/>:<p role="status">Checking published intakes…</p>}
    </section>}
  </div>;
}
