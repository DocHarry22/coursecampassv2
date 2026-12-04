"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {simulationAdapter,fieldLabels,type FillKey} from "@/lib/applications/assisted/model";
import {mergePracticeAnswers,type PracticeAnswers} from "@/lib/applications/assisted/practice";
declare global {interface Window {CourseCompassFill:{fill:(doc:Document,a:unknown,url:string,v:Record<string,string>,keys:string[],replace?:string[])=>{filled:string[];skipped:string[];submitted:boolean}}}}
const fake:Record<string,string>={givenNames:"Demo",surname:"Learner",contactEmail:"demo@example.test",mobile:"+27820000000",addressLine:"1 Fictional Road",city:"Kalahari Demo Town",postalCode:"0001",schoolName:"Fictional Secondary",schoolYear:"2026",programmeCode:"DEMO-ENG",campus:"Demo campus",intake:"Simulation intake",householdIncome:"120000"};
export function Simulation(){
 const kind=useSearchParams().get("kind")==="funding"?"funding":"course";
 const [ready,setReady]=useState(false),[keys,setKeys]=useState<string[]>([]),[approve,setApprove]=useState(false),[message,setMessage]=useState(""),[step,setStep]=useState(1),[declared,setDeclared]=useState(false),[receipt,setReceipt]=useState(false),[answers,setAnswers]=useState<PracticeAnswers>({}),[assistance,setAssistance]=useState(true);
 useEffect(()=>{const s=document.createElement("script");s.src="/companion/engine.js";s.onload=()=>setReady(true);s.onerror=()=>setMessage("Filling assistance could not load. You can complete the practice form manually.");document.head.appendChild(s);return()=>s.remove();},[]);
 const adapter=simulationAdapter(typeof location!=="undefined"?location.origin:"https://coursecompass.invalid",kind);
 const fields=adapter.fields.filter(f=>step===1?!["programmeCode","campus","intake","householdIncome"].includes(f.key):["programmeCode","campus","intake","householdIncome"].includes(f.key));
 function capture(form:HTMLFormElement){const entries=Array.from(new FormData(form).entries());setAnswers(previous=>mergePracticeAnswers(previous,entries));}
 function clearApproval(){setApprove(false);setDeclared(false);}
 function fill(){try{const r=window.CourseCompassFill.fill(document,adapter,location.href,fake,keys);clearApproval();const form=document.querySelector<HTMLFormElement>('form[data-cc-simulation]');if(form)capture(form);setMessage(`${r.filled.length} approved fictional fields filled; ${r.skipped.length} left unchanged. Check them before continuing.`);}catch(e){setMessage((e as Error).message);}}
 const summary=<dl className="guided-copy-list">{adapter.fields.map(f=><div key={f.key}><dt>{fieldLabels[f.key as FillKey]}</dt><dd>{answers[f.key as FillKey]||"No answer yet — complete manually if needed"}</dd></div>)}</dl>;
 return <div className="section-shell content-section companion">
  <p className="eyebrow">FICTIONAL PRACTICE ONLY</p><h1>Kalahari Demonstration {kind==="course"?"Institute":"Bursary"}</h1>
  <p>No real institution receives this form. Use fictional details only. Entered values remain in this page's memory; reloading clears them. This exercise does not establish support for a real portal.</p>
  <Link href="/applications/assistant">Return to my companion</Link><p role="status" aria-live="polite">{message}</p>
  {receipt?<section className="guided-panel"><h2>Practice completed</h2><p>Fictional reference: DEMO-ONLY-001. No real application was submitted.</p><h3>Your practice answers</h3>{summary}<button onClick={()=>location.reload()}>Start another practice</button></section>:<>
   <button className="button button-secondary" type="button" onClick={()=>{clearApproval();setAssistance(v=>!v);}}>{assistance?"Continue manually":"Show filling assistance"}</button>
   {assistance?<section className="guided-panel"><h2>Preview fictional details for page {step}</h2><p>Choose fields individually. The helper preserves existing answers. Real websites may save drafts before you submit.</p>
    {fields.map(f=><label className="guided-check" key={f.key}><input type="checkbox" checked={keys.includes(f.key)} onChange={e=>{clearApproval();setKeys(v=>e.target.checked?[...v,f.key]:v.filter(x=>x!==f.key));}}/><span>{f.label}: <strong>{fake[f.key]}</strong></span></label>)}
    {kind==="funding"&&step===2?<p>This fictional income is annual gross household income for the learner and guardian. Do not reuse it on a real application.</p>:null}
    <label className="guided-check"><input type="checkbox" checked={approve} onChange={e=>setApprove(e.target.checked)}/>I approve these fictional values for this page.</label><button className="button button-primary" disabled={!ready||!approve||!keys.length} onClick={fill}>Fill selected practice fields</button>
   </section>:<p>Manual practice selected. Filling assistance is optional.</p>}
   <form data-cc-simulation={adapter.fingerprint} className="guided-panel" onInput={e=>{const target=e.target;if((target instanceof HTMLInputElement||target instanceof HTMLSelectElement)&&target.name&&adapter.fields.some(f=>f.key===target.name)){clearApproval();capture(e.currentTarget);}}} onChange={e=>{const target=e.target;if((target instanceof HTMLInputElement||target instanceof HTMLSelectElement)&&target.name&&adapter.fields.some(f=>f.key===target.name)){clearApproval();capture(e.currentTarget);}}} onSubmit={e=>{e.preventDefault();capture(e.currentTarget);if(step===1){setStep(2);setKeys([]);clearApproval();setMessage("Review your choices on page 2. Your first-page answers are retained in this practice.");}else if(declared)setReceipt(true);}}>
    <h2>Application form · page {step} of 2</h2><div className="guided-grid">{fields.map(f=><label key={f.key}>{f.label}{["campus","intake","programmeCode"].includes(f.key)?<select name={f.key} data-cc-field={f.key} defaultValue={answers[f.key as FillKey]??""}><option value="">Choose yourself</option><option value={fake[f.key]}>{fake[f.key]}</option><option value="OTHER">Another option (manual)</option></select>:<input name={f.key} data-cc-field={f.key} autoComplete="off" defaultValue={answers[f.key as FillKey]??""}/>}</label>)}</div>
    {step===2?<><label>Supporting document<input type="file" onChange={()=>setMessage("Practice file selected locally. Nothing is uploaded or retained in the answer summary.")}/></label><details><summary>Review all practice answers</summary>{summary}</details><label className="guided-check"><input type="checkbox" checked={declared} onChange={e=>setDeclared(e.target.checked)}/>I reviewed this fictional practice application myself.</label><button className="button button-secondary" type="button" onClick={e=>{capture(e.currentTarget.form!);setStep(1);setKeys([]);clearApproval();setMessage("Your answers are retained. Review any changes before continuing.");}}>Back to personal details</button></>:null}
    <button className="button button-secondary" type="submit" disabled={step===2&&!declared}>{step===1?"Review page 2":"Finish fictional practice"}</button>
   </form>
  </>}
 </div>;
}
