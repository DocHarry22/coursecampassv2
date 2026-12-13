import {useRef,useState} from "react";
import {LockKeyhole,GripVertical} from "lucide-react";
import {learnerFeatures as features,learnerFeatureTopics,type LearnerFeatureId as ID} from "@/lib/learner-features";
import {asMode,getFeatureAccess,ids,isFeature,planInfo,protectedFeature,registry,tiers,type Mode,type Registry} from "@/lib/access/policy";
import {assigned,changes,describe,featuresFor,validateRules} from "@/lib/access/registry";
import {destination,notes,protection,releaseText} from "@/lib/access/directory";
import {PreviewButton} from "@/app/components/access/Preview";
import {Review,TierSummary} from "./Review";

type Plan=typeof tiers[number];
const next=(t:Plan)=>tiers[tiers.indexOf(t)+1]??"off";
type Choice=Plan|"off"|"pause"|"resume";
export function Library({active,policy,edit,test,mode,pin,apply}:{
  active:Registry;policy:Registry;edit:boolean;test:boolean;mode:Mode;pin?:number;apply:(p:Registry)=>void;
}){
  const [q,search]=useState(""),[category,group]=useState(""),[release,filter]=useState(""),
    [plan,choose]=useState(""),[scope,setScope]=useState(""),[tier,setTier]=useState<Plan>("plus"),
    [selection,select]=useState<ID[]>([]),[targets,target]=useState<ID[]>([]),
    [choice,setChoice]=useState<Choice>("plus"),[hint,setHint]=useState("");
  const sheet=useRef<HTMLDialogElement>(null);
  const catalogue=featuresFor(policy),diff=changes(active,policy);
  const rows=ids.filter(id=>{
    const f=catalogue[id];
    return (id+" "+f.title).toLowerCase().includes(q.toLowerCase().trim()) && (!category||category===f.topic) &&
      (!release||release===f.status)&&(!plan||plan===f.minimumPlan&&!f.unassigned)&&
      (!scope||(scope==="changed"?diff.includes(id):scope==="missing"?features[id].status==="planned":
        scope==="unassigned"?f.unassigned:scope==="protected"?protectedFeature(id):
        scope==="included"?assigned(f,tier):!assigned(f,tier)));
  });
  function open(list:ID[],to:Choice=tier,info=""){
    target(list);setChoice(to);setHint(info);sheet.current?.showModal();
  }
  const candidate=structuredClone(policy);
  for(const id of targets){
    const r=candidate.rules[id];
    if(choice==="off")r.unassigned=true;
    else if(choice==="pause")r.status="unavailable";
    else if(choice==="resume")r.status=registry.rules[id].status;
    else{delete r.unassigned;r.minimumPlan=choice;}
  }
  let invalid="";
  try{validateRules(candidate.rules,"draft");}catch(e){invalid=(e as Error).message;}
  const drop=(key:string,to:Plan)=>{
    if(!isFeature(key)||protectedFeature(key))return;
    const r=policy.rules[key];
    open([key],to,assigned(r,to)?"Already included. Changing the minimum can remove access from lower plans.":"");
  };
  return <>
    <TierSummary policy={policy} drop={edit?drop:undefined}/>
    <h2>Feature access matrix</h2>
    <div className="pa-tools pr-filters">
      <input type="search" aria-label="Search features" placeholder="Search name or ID" value={q} onChange={e=>search(e.target.value)}/>
      <select aria-label="Category" value={category} onChange={e=>group(e.target.value)}><option value="">All categories</option>
        {Object.entries(learnerFeatureTopics).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
      <select aria-label="Minimum plan" value={plan} onChange={e=>choose(e.target.value)}><option value="">All plans</option>
        {tiers.map(t=><option key={t} value={t}>{planInfo(t).name}</option>)}</select>
      <select aria-label="Release status" value={release} onChange={e=>filter(e.target.value)}><option value="">All releases</option>
        {Object.entries(releaseText).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select>
      <select aria-label="Assignment" value={scope} onChange={e=>setScope(e.target.value)}><option value="">All assignments</option>
        <option value="included">On selected plan</option><option value="excluded">Outside selected plan</option>
        <option value="unassigned">Off catalogue</option><option value="protected">Protected</option>
        <option value="changed">Changed</option><option value="missing">No implementation</option></select>
    </div>
    <div className="pa-tools pr-selection">
      <span role="status">{rows.length} of {ids.length} shown</span>
      <label>Selected plan <select value={tier} onChange={e=>setTier(e.target.value as Plan)}>
        {tiers.map(t=><option key={t} value={t}>{planInfo(t).name}</option>)}</select></label>
      {edit&&<><button className="pa-action" disabled={!selection.length} onClick={()=>open(selection)}>Change selected ({selection.length})</button>
        {selection.length>0&&<button className="pa-link" onClick={()=>select([])}>Clear selection</button>}</>}
    </div>
    {!rows.length&&<div className="pa-line">No matching features. <button className="pa-link" onClick={()=>{search("");group("");filter("");choose("");setScope("");}}>Clear filters</button></div>}
    {rows.map(id=>{
      const f=catalogue[id],locked=protectedFeature(id),included=assigned(f,tier),d=getFeatureAccess(asMode(mode),id,{},policy);
      return <article className="pr-feature" key={id} data-feature={id} data-min={f.minimumPlan}>
        <div className="pr-row">
          <div className="pr-name" draggable={edit&&!locked} onDragStart={e=>e.dataTransfer.setData("text/plain",id)}>
            {locked?<LockKeyhole size={18} aria-label="Protected"/>:edit&&<><GripVertical size={17} aria-hidden/>
              <input type="checkbox" checked={selection.includes(id)} aria-label={"Select "+f.title}
                onChange={e=>select(e.target.checked?[...selection,id]:selection.filter(k=>k!==id))}/></>}
            <div><strong>{f.title}</strong><small>{id}</small>
              <small>{locked?"Protected · ":""}{describe(f)}{diff.includes(id)?" · Changed":""}</small></div>
          </div>
          {tiers.map(t=>{
            const state=!assigned(f,t)?"Excluded":f.minimumPlan===t?"Direct":"Inherited";
            return <span className={"pr-cell "+state} key={t} data-selected={tier===t}>{planInfo(t).name}<b>{state}</b></span>;
          })}
        </div>
        <div className="pa-tools">
          <details><summary>Details and checks</summary>
            <p>{learnerFeatureTopics[f.topic]} · {f.description}</p><p>{notes[id]}</p>
            <p>Requires {f.dependsOn?.map(k=>features[k].title).join(", ")||"no other tool"}. Release ceiling · {releaseText[features[id].status]}</p>
            <p>{protection(id)} · {mode} decision · {d.reason}</p>
            <a className="pa-link" href={f.unassigned?"/pricing":destination(id)}>Open {features[id].status==="planned"?"pricing entry":"workflow"}</a>
            {test&&<PreviewButton draft={pin} mode={mode} href={f.unassigned?"/product":destination(id)}>Test as {mode}</PreviewButton>}
          </details>
          {edit&&!locked&&<>
            <button className="pa-link" onClick={()=>open([id],included?f.minimumPlan:tier)}>Change plan</button>
            <button className="pa-link" onClick={()=>open([id],included?next(tier):tier,
              included&&f.minimumPlan!==tier?"This is inherited. Removing it here also removes it from lower plans.":"")}>
              {included?"Remove from ":"Include in "}{planInfo(tier).name}</button></>}
        </div>
      </article>;
    })}
    <dialog className="pa-modal" ref={sheet} aria-labelledby="pr-change">
      <div className="pa-body"><h2 id="pr-change">Change minimum plan</h2>
        <p>{targets.map(id=>features[id].title).join(", ")}</p>
        {hint&&<p>{hint}</p>}
        <div className="pa-tools"><select aria-label="New minimum or availability" value={choice} onChange={e=>setChoice(e.target.value as Choice)}>
          {tiers.map(t=><option key={t} value={t}>{planInfo(t).name} and above</option>)}
          <option value="off">Remove from catalogue</option>{targets.every(id=>features[id].status!=="planned")&&<option value="pause">Pause availability</option>}
          <option value="resume">Restore supported release</option>
        </select></div>
        <div aria-live="polite"><Review before={policy} after={candidate}/>{invalid&&<p role="alert">{invalid}</p>}</div>
        <div className="pa-row"><button className="pa-link" onClick={()=>sheet.current?.close()}>Cancel</button>
          <button className="pa-action" disabled={!!invalid||!changes(policy,candidate).length} onClick={()=>{
            sheet.current?.close();select([]);apply(candidate);
          }}>Apply to draft</button></div>
      </div>
    </dialog>
  </>;
}
