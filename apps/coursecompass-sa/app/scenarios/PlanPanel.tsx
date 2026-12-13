"use client";
import {useEffect,useRef,useState} from "react";
import type {Marks} from "@/lib/catalogue/comparison";
import type {Plan} from "@/lib/planning/model";
import {scenarioIssues} from "@/lib/catalogue/scenarios";

type Props={ids:string[];baseline:Marks|null;scenario:Marks|null;preview:boolean;onRestore:(plan:Plan)=>void};
const path="/api/v1/me/planning-scenarios";
export function PlanPanel({ids,baseline,scenario,preview,onRestore}:Props){
  const [plans,setPlans]=useState<Plan[]|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false),[retry,setRetry]=useState(0),[editing,setEditing]=useState<Plan|null>(null);
  const [name,setName]=useState("My backup plan"),[kind,setKind]=useState<Plan["kind"]>("backup"),[includeMarks,setIncludeMarks]=useState(true);
  const [renaming,setRenaming]=useState<string|null>(null),[newName,setNewName]=useState(""),[removing,setRemoving]=useState<string|null>(null);
  const title=useRef<HTMLHeadingElement>(null),nameInput=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const abort=new AbortController();
    fetch(path,{cache:"no-store",signal:abort.signal}).then(async r=>{
      const result=await r.json();if(abort.signal.aborted)return;
      if(!r.ok){setError(result.error?.message??"Your plans could not be loaded.");return;}
      setPlans(result.data.plans);setError("");
    }).catch(()=>{if(!abort.signal.aborted)setError("Couldn’t load your plans. Check your connection and retry.");});
    return ()=>abort.abort();
  },[retry]);
  async function mutate(method:string,body:object){
    setBusy(true);setError("");setNotice("");
    try{
      const r=await fetch(path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const result=await r.json();
      if(!r.ok){
        setError(result.error?.code==="VERSION_CONFLICT"?"This plan changed in another tab. Your draft is still here. Reload saved plans, then open the current version before editing again.":result.error?.message??"Couldn’t save this change. Your draft is still here.");
        return null;
      }
      setRetry(value=>value+1);return result.data;
    }catch{setError("We couldn’t confirm the change. Reload saved plans to check before trying again. Your working marks are still here.");return null;}
    finally{setBusy(false);}
  }
  const invalid=[...(baseline?scenarioIssues(baseline):[]),...(scenario?scenarioIssues(scenario):[])];
  async function save(){
    if(includeMarks&&invalid.length){setError("Correct the mark entries before saving, or untick Save these mark copies.");return;}
    const body={name,kind,offeringIds:ids,baseline:includeMarks?baseline:null,scenario:includeMarks?scenario:null};
    const data=await mutate(editing?"PUT":"POST",editing?{...body,id:editing.id,expectedRevision:editing.revision}:body);
    if(data?.plan){setEditing(data.plan);setNotice("Saved "+data.plan.name+" · version "+data.plan.revision+". Your original academic profile is unchanged.");}
  }
  function open(plan:Plan){
    setEditing(plan);setName(plan.name);setKind(plan.kind);setIncludeMarks(Boolean(plan.baseline||plan.scenario));
    setError("");setNotice("Opened "+plan.name+" · version "+plan.revision+". Review unavailable choices before saving.");
    onRestore(plan);
  }
  return <section className="cp-panel sc-plans" aria-labelledby="saved-plans-heading" data-plan-panel>
    <h2 id="saved-plans-heading" ref={title} tabIndex={-1}>Your private plans</h2>
    <p>Keep a preferred route, backup or lower-cost idea. A lower-cost label is your planning choice; check the fee evidence before assuming savings.</p>
    <p><a href="/product?q=sharing">Review a plan together</a> · Select courses for a separate, read-only copy. Removing a plan ends its shares.</p>
    {preview&&<p className="sc-note">Read-only inspection. These plans are fictional. Saving and removing are disabled.</p>}
    <form onSubmit={e=>{e.preventDefault();void save();}} autoComplete="off">
      <div className="cp-fields"><label>Plan name<input ref={nameInput} name="plan-name" value={name} maxLength={80} required onChange={e=>setName(e.target.value)}/></label>
        <label>Plan purpose<select value={kind} onChange={e=>setKind(e.target.value as Plan["kind"])}><option value="preferred">Preferred</option><option value="backup">Backup</option><option value="lower-cost">Lower-cost idea</option></select></label></div>
      <p>{ids.length} course{ids.length===1?"":"s"} selected above · {editing?"Editing version "+editing.revision:"New plan"}</p>
      {(baseline||scenario)&&<label className="sc-check"><input type="checkbox" checked={includeMarks} onChange={e=>setIncludeMarks(e.target.checked)}/>Save these mark copies with this plan</label>}
      <div className="cp-actions"><button className="cp-primary" type="submit" disabled={preview||busy||!ids.length||!name.trim()}>{busy?"Saving…":editing?"Save plan changes":"Save new plan"}</button>
        {editing&&<button type="button" disabled={busy} onClick={()=>{setEditing(null);setName("My backup plan");setKind("backup");setNotice("Your working choices are ready to save as a new plan.");nameInput.current?.focus();}}>Create a new plan</button>}
        <button type="button" disabled={busy} onClick={()=>setRetry(value=>value+1)}>Reload saved plans</button></div>
    </form>
    {error&&<p role="alert">{error}</p>}{notice&&<p role="status" className="sc-note">{notice}</p>}
    {!plans&&!error?<p role="status">Loading saved plans…</p>:plans?.length===0?<p role="status">No plans yet. Choose a course above and save your first plan.</p>:null}
    <div className="sc-plan-list">{plans?.map(plan=><article key={plan.id}>
      <h3>{plan.name}</h3><p>{plan.kind==="lower-cost"?"Lower-cost idea":plan.kind==="preferred"?"Preferred":"Backup"} · version {plan.revision} · {plan.choices.length} course{plan.choices.length===1?"":"s"}</p>
      <ul>{plan.choices.map(choice=><li key={choice.id}>{choice.name} · {choice.institutionName} · {choice.intakeYear}{!choice.available&&<strong> · No longer published</strong>}</li>)}</ul>
      <p>{plan.baseline||plan.scenario?"Includes private mark copies":"Course choices only"}</p>
      <div className="cp-actions"><button disabled={busy} onClick={()=>open(plan)}>Open plan</button>
        <button disabled={preview||busy} onClick={()=>{setRenaming(plan.id);setNewName(plan.name);}}>Rename</button>
        <button disabled={preview||busy} onClick={async()=>{const data=await mutate("POST",{duplicateId:plan.id,expectedRevision:plan.revision,name:(plan.name+" copy").slice(0,80)});if(data?.plan)setNotice("Created "+data.plan.name+" as a separate plan.");}}>Duplicate</button>
        <button disabled={preview||busy} onClick={()=>setRemoving(plan.id)}>Remove</button></div>
      {renaming===plan.id&&<form onSubmit={async e=>{e.preventDefault();const data=await mutate("PATCH",{id:plan.id,expectedRevision:plan.revision,name:newName});if(data?.plan){setRenaming(null);if(editing?.id===plan.id){setEditing(data.plan);setName(data.plan.name);}setNotice("Plan renamed.");}}}>
        <label>New name for {plan.name}<input value={newName} required maxLength={80} onChange={e=>setNewName(e.target.value)}/></label><div className="cp-actions"><button disabled={busy} type="submit">Save name</button><button type="button" onClick={()=>setRenaming(null)}>Cancel rename</button></div></form>}
      {removing===plan.id&&<div className="sc-remove" role="group" aria-label={"Confirm removal of "+plan.name}><p>Remove <strong>{plan.name}</strong> and its saved mark copies? Your Free shortlist and academic profile are kept.</p><div className="cp-actions"><button disabled={busy} onClick={async()=>{const data=await mutate("DELETE",{id:plan.id,expectedRevision:plan.revision,confirm:"REMOVE PLAN"});if(data){setRemoving(null);if(editing?.id===plan.id)setEditing(null);setNotice("Plan removed.");}}}>Remove this plan</button><button onClick={()=>setRemoving(null)}>Keep this plan</button></div></div>}
    </article>)}</div>
  </section>;
}
