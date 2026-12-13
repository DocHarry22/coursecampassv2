"use client";
import {useEffect,useRef,useState} from "react";
import {BookOpen,History,LayoutGrid,ScanEye} from "lucide-react";
import {asMode,getFeatureAccess,ids,registry,tiers,type Mode,type Registry} from "@/lib/access/policy";
import {changes,describe,type Workspace,type Rights,type Action} from "@/lib/access/registry";
import {learnerFeatures} from "@/lib/learner-features";
import reference from "@/lib/access/reference-v44.json";
import reviewed from "@/lib/access/reference.json";
import {ModePicker,PreviewButton} from "@/app/components/access/Preview";
import {Library} from "./Library";
import {Review,TierSummary} from "./Review";

const tabs=[["Overview",LayoutGrid],["Feature library",BookOpen],["Test access",ScanEye],["History",History]] as const;
const matches=(fixture:Record<string,string[]>,config:Registry)=>Object.keys(fixture).filter(key=>{
  if (!Object.hasOwn(config.rules,key)) return false;
  const id=key as keyof typeof reviewed;
  const [min,status]=fixture[id];
  return tiers.every((t,i)=>{
    const d=getFeatureAccess(asMode(t),id,{},config), included=i>=tiers.indexOf(min as typeof t);
    return d.minimumPlan===min&&d.status===status&&d.included===included&&d.allowed===(included&&status!=="planned");
  });
}).length;
export function Matrix({initial,rights}:{initial:Workspace;rights:Rights}){
  const [state,setState]=useState(initial),[tab,show]=useState(0),[mode,setMode]=useState<Mode>("free"),
    [useDraft,toggle]=useState(!!initial.draft),[reason,explain]=useState(initial.draft?.reason??""),
    [policy,setPolicy]=useState((initial.draft??initial.active).policy),
    [past,undo]=useState<Registry[]>([]),[future,redo]=useState<Registry[]>([]),
    [message,announce]=useState(""),[error,fail]=useState(""),[busy,wait]=useState(false),
    [conflict,compare]=useState<Workspace|null>(null),[compareId,left]=useState(initial.active.sequence),[target,right]=useState(0),
    [operation,confirm]=useState<Action>("publish"),[note,write]=useState("");
  const modal=useRef<HTMLDialogElement>(null);
  const {active,draft,head,history}=state;
  const other=history.find(h=>h.sequence===target)??history.at(-1)!;
  const from=history.find(h=>h.sequence===compareId)??active;
  const saved=(draft??active).policy,dirty=!!changes(saved,policy).length;
  const diff=changes(active.policy,policy);
  const pin=useDraft?draft?.sequence:undefined;
  const testing=pin?draft!.policy:active.policy;
  function change(next:Registry){
    undo([...past,policy]);redo([]);setPolicy(next);announce("Draft updated. Review the affected plans.");fail("");
  }
  function review(action:Action){
    confirm(action);write(action==="publish"?draft?.reason??"":"");modal.current?.showModal();
  }
  async function send(action:Action,why:string){
    if(busy||conflict)return;
    wait(true);fail("");announce("Saving…");
    const command={head,action,reason:why,rules:action==="draft"?policy.rules:undefined,
      source:action==="publish"?draft?.sequence:action==="restore"?other.sequence:undefined};
    try{
      const r=await fetch("/api/admin/plans",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(command)});
      const body=await r.json();
      if(r.status===409){
        const latest=await fetch("/api/admin/plans",{cache:"no-store"});
        if(latest.ok)compare((await latest.json()).data);
      }
      if(!r.ok)throw Error(body.error?.message??"Save failed. Please retry.");
      const next:Workspace=body.data;
      setState(next);setPolicy((next.draft??next.active).policy);toggle(!!next.draft);explain(next.draft?.reason??"");
      left(next.active.sequence);right(0);
      if(action!=="draft"){undo([]);redo([]);show(0);}
      announce(action==="draft"?"Staff draft saved. Learner access is unchanged.":action==="discard"?"Draft discarded.":"Active revision "+next.active.policy.version+".");
    }catch(e){fail((e as Error).message);announce("");}
    finally{wait(false);}
  }
  useEffect(()=>{
    if(!dirty||!diff.length||!rights.edit||reason.trim().length<5||busy||error||conflict)return;
    const timer=setTimeout(()=>void send("draft",reason),2000);
    return ()=>clearTimeout(timer);
    // Save only when the proposed policy and its reason have settled.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[policy,reason,dirty,busy,error,conflict,rights.edit,diff.length]);
  useEffect(()=>{
    if(!dirty)return;
    const guard=(event:BeforeUnloadEvent)=>event.preventDefault();
    window.addEventListener("beforeunload",guard);
    return ()=>window.removeEventListener("beforeunload",guard);
  },[dirty]);
  const chooseVersion=(label:string,value:number,set:(n:number)=>void)=><label>{label} <select value={value} onChange={e=>set(Number(e.target.value))}>
    {history.map(r=><option key={r.sequence} value={r.sequence}>{r.policy.version}</option>)}</select></label>;
  return <section className="pa-wrap pr" data-policy={active.policy.version}>
    <div className="pa-row"><a href="/admin" className="pa-link">Admin dashboard</a><span>Published · {active.policy.version}</span></div>
    <div className="pa-hero"><span>COURSECOMPASS SA · PLAN MANAGEMENT</span><h1>Plans & features</h1>
      <p>Review what each plan includes. Test plan access with fictional learners before changing an assignment.</p>
      <div className="pr-state">{dirty?"Unsaved changes":draft?"Staff draft #"+draft.sequence:"Published catalogue"} · {diff.length} changed</div>
    </div>
    <nav className="pr-tabs" aria-label="Plan sections">{tabs.map(([name,Icon],i)=>
      <button key={name} aria-current={tab===i?"page":undefined} onClick={()=>show(i)}><Icon size={18}/>{name}</button>)}</nav>
    <div role="status">{message}</div>
    {!!state.rejected?.length&&<p role="alert">Invalid revisions skipped · {state.rejected.join(", ")}. Check the stored policy before making further changes.</p> }
    {error&&<div role="alert" className="pr-warning">{error} <a className="pa-link" href="/admin/plans">Reload saved work</a></div>}
    {conflict&&<><h2>Latest saved work compared with yours</h2><Review before={policy} after={(conflict.draft??conflict.active).policy}/></>}
    <fieldset disabled={busy||!!conflict}>
      {(tab===0||tab===1)&&rights.edit&&<div className="pr-work">
        <label>Reason for changes<input value={reason} placeholder="Explain the change to reviewers" maxLength={360} onChange={e=>explain(e.target.value)}/></label>
        <small>Staff-only draft. Autosaves after 2 seconds with a reason of at least 5 characters.</small>
        <div className="pa-tools">
          <button className="pa-link" disabled={!past.length} onClick={()=>{redo([policy,...future]);setPolicy(past.at(-1)!);undo(past.slice(0,-1));}}>Undo</button>
          <button className="pa-link" disabled={!future.length} onClick={()=>{undo([...past,policy]);setPolicy(future[0]);redo(future.slice(1));}}>Redo</button>
          <button className="pa-link" disabled={!dirty} onClick={()=>change(saved)}>Reset unsaved</button>
          <button className="pa-action" disabled={!dirty||!diff.length||reason.trim().length<5} onClick={()=>void send("draft",reason)}>Save draft</button>
          {draft&&<button className="pa-link" onClick={()=>review("discard")}>Discard draft</button>}
          {draft&&rights.publish&&<button className="pa-action" disabled={dirty} onClick={()=>review("publish")}>Review and publish</button>}
        </div>
        {dirty&&!diff.length&&<p>Discard the saved draft to return to the published assignments.</p>}
      </div>}
      {tab===0&&<>
        <h2>Plan overview</h2>
        <p>{dirty?"Unsaved proposal":draft?"Draft by "+draft.actor+" · "+draft.reason:"Current assignments"} · Monthly launch prices</p>
        <TierSummary policy={policy}/>
        <p>Free account controls are protected. Paid plans accept enquiries only.</p>
        <div className="pa-tools"><button className="pa-action" onClick={()=>show(1)}>Browse features</button>
          {rights.test&&<><ModePicker mode={mode} onChange={setMode}/><PreviewButton mode={mode} href="/product">Preview All tools</PreviewButton>
          <small>Published policy · 15 minutes · Read only across tabs</small></>}</div>
        {!!diff.length&&<Review before={active.policy} after={policy}/>}
        <p>Published assignments · {matches(reviewed,active.policy)} of {Object.keys(reviewed).length} rules match the reviewed catalogue. See History for intentional changes.</p>
        <p>Historical v44 check · {matches(reference,registry)} of {Object.keys(reference).length} original rules match. The reviewed catalogue adds five comparisons, three scenario tools, four planning tools and four alert previews.</p>
      </>}
      {tab===1&&<>
        {!!diff.length&&<details className="pa-line"><summary>Review {diff.length} changes</summary><Review before={active.policy} after={policy}/></details>}
        <Library policy={policy} active={active.policy} edit={rights.edit} test={rights.test&&!dirty} mode={mode} pin={pin} apply={change}/>
      </>}
      {tab===2&&<>
        <h2>Test access</h2>
        {!rights.test?<p>Your role allows viewing only.</p>:<>
          <p>Preview uses a fictional identity for 15 minutes across browser tabs. Save unfinished work first. Writes and external submissions are blocked.</p>
          {dirty&&<p>Only saved revisions can be tested. Save or reset unsaved changes first.</p>}
          <div className="pa-tools"><select aria-label="Policy to test" value={pin?"draft":"published"} onChange={e=>toggle(e.target.value==="draft")}>
            <option value="published">Published {active.policy.version}</option>
            {draft&&<option value="draft">Draft #{draft.sequence}</option>}</select><ModePicker mode={mode} onChange={setMode}/></div>
          <div className="pa-tools pr-links">{[["Products","/product"],["Pricing","/pricing"],["Application tools","/applications/assistant"],["Readiness","/applications/assistant?view=readiness"],["Test browser","/applications/assistant?view=pair"],["Mobile review","/applications/assistant?view=mobile"],["Device support","/product/devices"],["Plan sharing","/sharing/create"],["Comparison draft","/compare/report"],["Mark scenarios","/scenarios/marks"],["Alternative routes","/scenarios/routes"],["Backup plans","/scenarios/plans"],["My plan","/account/plan"]].map(([label,href])=>
            (mode!=="guest"||!href.startsWith("/a"))&&<PreviewButton key={href} mode={mode} draft={pin} href={href}>Preview {label}</PreviewButton>)}</div>
          <p>Policy decisions only. A supported record, permission or consent may still be required.</p>
          {ids.map(id=>{const d=getFeatureAccess(asMode(mode),id,{},testing);
            return <div className="pa-row" key={id}><strong>{learnerFeatures[id].title}</strong><span>{describe(testing.rules[id])}</span>
              <span className={"pa-tag "+(d.allowed?"verified":"locked")}>{d.reason}</span></div>;})}
        </>}
      </>}
      {tab===3&&<>
        <h2>Publication history</h2>
        <div className="pa-tools">{chooseVersion("Compare",from.sequence,left)}{chooseVersion("With",other.sequence,right)}</div>
        <Review before={from.policy} after={other.policy}/>
        {rights.restore&&other.sequence!==active.sequence&&<button className="pa-action" disabled={!!draft||dirty} onClick={()=>review("restore")}>Review restore to {other.policy.version}</button>}
        {(draft||dirty)&&<p>Finish or discard the draft before restoring.</p>}
        {history.map(r=><details key={r.sequence} className="pa-line"><summary><strong>{r.policy.version} · {r.action}</strong> {r.created_at.slice(0,16).replace("T"," ")} UTC</summary>
          <p>{r.actor} · {r.reason} {r.source!==null&&" · Source #"+r.source}</p>
          {r.draftActor&&<p>Prepared by {r.draftActor} · {r.draftReason}</p>}
          {r.sequence!==0&&<Review before={history.find(h=>h.sequence===r.base)?.policy??registry} after={r.policy}/>}</details>)}
      </>}
    </fieldset>
    <dialog ref={modal} className="pa-modal" aria-labelledby="pr-confirm"><div className="pa-body">
      <h2 id="pr-confirm">{operation==="discard"?"Discard shared draft?":operation==="restore"?"Restore "+other.policy.version+" as a new revision?":"Publish the saved draft?"}</h2>
      <Review before={active.policy} after={operation==="restore"?other.policy:saved}/>
      <label>Review reason<textarea value={note} maxLength={360} onChange={e=>write(e.target.value)}/></label>
      <div className="pa-row"><button className="pa-link" onClick={()=>modal.current?.close()}>Cancel</button>
      <button className="pa-action" disabled={busy||note.trim().length<5} onClick={()=>{modal.current?.close();void send(operation,note);}}>Confirm {operation}</button></div>
    </div></dialog>
  </section>;
}
