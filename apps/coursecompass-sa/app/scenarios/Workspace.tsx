"use client";
import {useRef,useState} from "react";
import {nscSubjects,type SubjectMark} from "@/lib/coursecompass";
import {defaultProfileSubjectIds,MAX_PROFILE_SUBJECTS} from "@/lib/academic-profile-subjects";
import {subjectLabel} from "@/lib/catalogue/fit-form";
import {verdict,type Marks,type Selection} from "@/lib/catalogue/comparison";
import {alternativeRoutes,copyMarks,scenarioComparison,scenarioIssues} from "@/lib/catalogue/scenarios";
import {feeBaselineLabel,feeLabel} from "@/lib/catalogue/model";
import type {ScenarioKind} from "@/lib/catalogue/scenario-tools";
import type {Plan} from "@/lib/planning/model";
import {MarkForm} from "../compare/MarkForm";
import {PlanPanel} from "./PlanPanel";

const languages=["English","Afrikaans","Setswana","isiZulu","isiXhosa","Sepedi","Sesotho","Siswati","Tshivenda","Xitsonga","isiNdebele","Other"];
const isLanguage=(id:string)=>id==="home-language"||id==="first-additional-language";
const sample:Marks={qualificationSystem:"NSC",bachelorsEntry:true,subjects:defaultProfileSubjectIds.map((subjectId,i)=>({subjectId,mark:[60,60,59,90,70,70,70][i],...(i===0?{subjectName:"English Home Language"}:i===1?{subjectName:"Setswana First Additional Language"}:{})}))};
type Props={kind:ScenarioKind;initialRows:Selection[];initialIds:string[];allowed:Record<ScenarioKind,boolean>;preview:boolean};
function focus(node:HTMLElement|null){requestAnimationFrame(()=>{node?.focus({preventScroll:true});node?.scrollIntoView({block:"start",behavior:"instant"});});}

export function Workspace({kind,initialRows,initialIds,allowed,preview}:Props){
  const [rows,setRows]=useState(initialRows),[ids,setIds]=useState(initialIds),[query,setQuery]=useState("");
  const [baseline,setBaseline]=useState<Marks|null>(null),[scenario,setScenario]=useState<Marks|null>(null),[editingBaseline,setEditingBaseline]=useState(false);
  const [mode,setMode]=useState(kind),[error,setError]=useState(""),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const [province,setProvince]=useState(""),[studyMode,setStudyMode]=useState(""),[field,setField]=useState(""),[budget,setBudget]=useState("");
  const [restored,setRestored]=useState<Plan|null>(null);
  const [routeBasis,setRouteBasis]=useState<"baseline"|"scenario">("baseline");
  const resultTitle=useRef<HTMLHeadingElement>(null),choiceTitle=useRef<HTMLHeadingElement>(null);
  const selected=ids.flatMap(id=>rows.filter(row=>row.offering.id===id));
  const missing=ids.filter(id=>!rows.some(row=>row.offering.id===id));
  const matches=rows.filter(({offering:o})=>query.toLowerCase().trim().split(/\s+/).every(word=>[o.name,o.institutionName,o.campus,o.province,o.studyField,o.studyMode,o.intakeYear].join(" ").toLowerCase().includes(word)));
  const issues=scenario?scenarioIssues(scenario):[];
  const baselineIssues=baseline?scenarioIssues(baseline):[];
  function choose(id:string){setIds(old=>old.includes(id)?old.filter(value=>value!==id):old.length<4?[...old,id]:old);setNotice("");}
  function apply(value:Marks|null){
    if(!value)return;
    setBaseline(copyMarks(value));setScenario(copyMarks(value));setEditingBaseline(false);setNotice("Baseline copied. You can change the hypothetical marks below.");focus(resultTitle.current);
  }
  function example(){
    const base=copyMarks(sample),next=copyMarks(sample);next.subjects=next.subjects.map(s=>s.subjectId==="mathematics"?{...s,mark:60}:s);
    setBaseline(base);setScenario(next);setEditingBaseline(false);setNotice("Fictional example: Mathematics changes from 59% to 60%. Other requirements still apply.");
    if(!ids.length){const choice=rows.find(r=>r.offering.id==="cc-wits-chemical-contact-2027")??rows[0];if(choice)setIds([choice.offering.id]);}
    focus(resultTitle.current);
  }
  async function refresh(){
    setBusy(true);setError("");
    try{const r=await fetch("/api/v1/scenarios/"+kind,{cache:"no-store"});const payload=await r.json();if(!r.ok)throw Error(payload.error?.message??"Unable to load courses.");setRows(payload.data.selected);setNotice("Catalogue refreshed. Your working marks are kept.");}
    catch(e){setError(e instanceof Error?e.message:"Unable to load courses. Retry shortly.");}finally{setBusy(false);}
  }
  function restore(plan:Plan){
    const unavailable=new Set(plan.choices.filter(choice=>!choice.available).map(choice=>choice.id));
    setRows(current=>current.filter(row=>!unavailable.has(row.offering.id)));
    setRestored(plan);setIds(plan.choices.map(choice=>choice.id));setBaseline(plan.baseline?copyMarks(plan.baseline):null);setScenario(plan.scenario?copyMarks(plan.scenario):plan.baseline?copyMarks(plan.baseline):null);
    setEditingBaseline(false);setNotice("Loaded private plan copies. Your academic profile is unchanged.");focus(choiceTitle.current);
  }
  const filteredBudget=budget.trim()?Number(budget)*100:undefined;
  const budgetError=filteredBudget!==undefined&&(!Number.isFinite(filteredBudget)||filteredBudget<0||filteredBudget>1e10);
  const routeMarks=routeBasis==="scenario"?scenario:baseline;
  const routeIssues=routeMarks?scenarioIssues(routeMarks):[];
  const alternatives=mode==="routes"&&!budgetError&&ids[0]?alternativeRoutes(rows,ids[0],routeMarks,{province:province||undefined,mode:studyMode||undefined,field:field||undefined,maxCostCents:filteredBudget}):[];
  return <div data-workspace={kind}>
    <section className="cp-panel sc-intro">
      <h2>{mode==="marks"?"Try a change without changing your results":mode==="routes"?"Start with the course you prefer":"Build a plan you can return to"}</h2>
      <p>{mode==="marks"?"Choose one to four courses. Copy your saved results or enter a baseline, then change the hypothetical copy.":mode==="routes"?"Related published routes include their entry gaps and evidence limits. Add marks for a more useful comparison.":"Select up to four published courses. Save a named plan privately, then open it after signing in again."}</p>
      <p className="sc-note">{mode==="marks"?"Fictional example: Mathematics 59% to 60%. A higher score can still miss a required subject or another condition.":"Meeting recorded minimums does not guarantee admission. Confirm current entry conditions and dates with the provider."}</p>
      {mode==="marks"&&<button onClick={example}>Try the fictional 59% to 60% change</button>}
      {restored&&<div className="cp-actions"><span>Working from {restored.name}</span>{allowed.marks&&mode!=="marks"&&<button onClick={()=>setMode("marks")}>Edit hypothetical copy</button>}{allowed.routes&&mode!=="routes"&&<button onClick={()=>{setRouteBasis(scenario?"scenario":"baseline");setMode("routes");}}>Explore alternatives</button>}</div>}
    </section>
    <section className="cp-panel">
      <div className="cp-heading"><h2 ref={choiceTitle} tabIndex={-1}>Selected study routes</h2><span role="status">{ids.length} of 4 selected</span></div>
      {missing.length>0&&<div role="alert"><p>A saved intake is no longer published. Its name is kept in your saved plan; no replacement was chosen.</p><ul>{missing.map(id=><li key={id}>{restored?.choices.find(c=>c.id===id)?.name??"Unavailable intake"} <button onClick={()=>setIds(old=>old.filter(value=>value!==id))}>Remove unavailable choice</button></li>)}</ul></div>}
      <div className="cp-selection">{selected.map(({offering:o},i)=><article key={o.id} data-pinned={i===0}><strong>{i===0?"Preferred reference · ":""}{o.name}</strong><p>{o.institutionName} · {o.campus} · {o.intakeYear}</p><div className="cp-actions">{i>0&&<button onClick={()=>setIds([o.id,...ids.filter(id=>id!==o.id)])}>Make reference</button>}<button onClick={()=>choose(o.id)}>Remove {o.institutionId.toUpperCase()} choice</button><a href={"/courses/"+o.id}>Course details</a></div></article>)}</div>
      <details className="sc-picker" open={ids.length===0}><summary>{ids.length?"Add or change course choices":"Choose a course"}</summary>
        <label>Search courses, campuses or fields<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="For example: engineering or Northern Cape"/></label>
        <div className="cp-options" role="group" aria-label="Published study routes">{matches.map(({offering:o})=><button key={o.id} disabled={ids.includes(o.id)||ids.length>=4} onClick={()=>choose(o.id)}><span><strong>{o.name}</strong><span>{o.institutionName} · {o.campus} · {o.intakeYear} · {o.studyMode}</span></span><span>{ids.includes(o.id)?"Selected":"Add"}</span></button>)}</div>
        {!matches.length&&<p role="status">No matching published routes. <button onClick={()=>setQuery("")}>Clear search</button></p>}
      </details>
      <div className="cp-actions"><button disabled={busy} onClick={refresh}>{busy?"Refreshing…":"Recheck catalogue"}</button><a href="/resources?category=prospectus">Browse prospectuses</a></div>
      {error&&<p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    </section>
    {mode!=="plans"&&(!baseline||editingBaseline)&&<MarkForm key={editingBaseline?"edit":"initial"} preview={preview} profileUrl={"/api/v1/scenarios/"+kind+"?profiles=1"} summary={mode==="marks"?"Choose baseline marks":"Add marks to check route requirements"} applyLabel={mode==="marks"?"Use as baseline":"Use these marks"} fictionalMarks={sample.subjects} initialOpen onApply={apply}/>}
    {baseline&&mode!=="plans"&&<section className="cp-panel sc-baseline"><div className="cp-heading"><h2>Baseline copy</h2><button onClick={()=>setEditingBaseline(value=>!value)}>{editingBaseline?"Keep current baseline":"Choose another baseline"}</button></div><p>{baseline.qualificationSystem||"Qualification unconfirmed"} · Bachelor’s entry {baseline.bachelorsEntry===undefined?"unconfirmed":baseline.bachelorsEntry?"confirmed by you":"not confirmed"}</p><div className="sc-baseline-marks">{baseline.subjects.map(s=><span key={s.subjectId}>{s.subjectName??subjectLabel(s.subjectId)} <strong>{s.mark}%</strong></span>)}</div></section>}
    {!!baselineIssues.length&&<div className="cp-panel" role="alert"><strong>Check the baseline entries</strong><ul>{baselineIssues.map(issue=><li key={issue}>{issue}</li>)}</ul><button onClick={()=>setEditingBaseline(true)}>Choose another baseline</button></div>}
    {mode==="marks"&&baseline&&scenario&&<section className="cp-panel sc-hypothetical">
      <div className="cp-heading"><h2>Hypothetical marks</h2><button onClick={()=>{setScenario(copyMarks(baseline));setNotice("Hypothetical marks reset to the baseline.");}}>Reset to baseline</button></div>
      <p>Change marks, or try a different subject combination. These values update this working copy only.</p>
      <div className="cp-fields"><label>Hypothetical qualification<select value={scenario.qualificationSystem??""} onChange={e=>setScenario({...scenario,qualificationSystem:e.target.value})}><option value="">Not confirmed</option><option>NSC</option><option>IEB</option><option>Other</option></select></label><label>Hypothetical bachelor’s entry<select value={scenario.bachelorsEntry===undefined?"":String(scenario.bachelorsEntry)} onChange={e=>setScenario({...scenario,bachelorsEntry:e.target.value?e.target.value==="true":undefined})}><option value="">Not confirmed</option><option value="true">Yes</option><option value="false">No</option></select></label></div>
      <div className="sc-subjects">{scenario.subjects.map((s,i)=>{
        const patch=(value:Partial<SubjectMark>)=>setScenario({...scenario,subjects:scenario.subjects.map((row,j)=>j===i?{...row,...value}:row)});
        const original=baseline.subjects.find(old=>old.subjectId===s.subjectId);
        const lang=languages.find(l=>s.subjectName?.toLowerCase().startsWith(l.toLowerCase()+" "))??"";
        return <div className="sc-subject" key={i}><div><label>Hypothetical subject {i+1}<select value={s.subjectId} onChange={e=>patch({subjectId:e.target.value,subjectName:undefined})}>{nscSubjects.map(option=><option key={option.id} value={option.id} disabled={scenario.subjects.some((r,j)=>j!==i&&r.subjectId===option.id)}>{option.name}</option>)}</select></label>{isLanguage(s.subjectId)&&<label>Language name<select value={lang} onChange={e=>patch({subjectName:e.target.value?e.target.value+" "+subjectLabel(s.subjectId):undefined})}><option value="">Not confirmed</option>{languages.map(l=><option key={l}>{l}</option>)}</select></label>}</div><div className="sc-mark"><span>Baseline</span><strong>{original?original.mark+"%":"New subject"}</strong><label>Hypothetical %<input aria-label={"Hypothetical "+subjectLabel(s.subjectId)+" percentage"} type="number" min="0" max="100" step="1" inputMode="numeric" value={Number.isFinite(s.mark)?s.mark:""} onChange={e=>patch({mark:e.target.value.trim()?Number(e.target.value):NaN})}/></label></div><button onClick={()=>setScenario({...scenario,subjects:scenario.subjects.filter((_,j)=>j!==i)})} aria-label={"Remove hypothetical "+subjectLabel(s.subjectId)}>Remove</button></div>;
      })}</div>
      {scenario.subjects.length<MAX_PROFILE_SUBJECTS&&<button onClick={()=>{const next=nscSubjects.find(s=>!scenario.subjects.some(row=>row.subjectId===s.id));if(next)setScenario({...scenario,subjects:[...scenario.subjects,{subjectId:next.id,mark:NaN}]});}}>Add hypothetical subject</button>}
      {!!issues.length&&<div role="alert"><strong>Check the hypothetical entries</strong><ul>{issues.map(issue=><li key={issue}>{issue}</li>)}</ul></div>}
    </section>}
    {notice&&<p className="sc-note" role="status">{notice}</p>}
    {baseline&&scenario&&<div className="cp-panel cp-actions" aria-label="Continue planning">{mode==="marks"&&allowed.routes&&<button onClick={()=>{setRouteBasis("scenario");setMode("routes");}}>Find alternatives for these marks</button>}{mode==="routes"&&allowed.marks&&<button onClick={()=>setMode("marks")}>Return to mark changes</button>}</div>}
    {mode==="marks"&&<section className="cp-results"><h2 ref={resultTitle} tabIndex={-1}>What changes?</h2>
      {!baseline||!scenario?<p>Choose baseline marks or try the fictional example.</p>:!selected.length?<p>Select at least one published course above.</p>:!!issues.length||!!baselineIssues.length?<p>Correct the baseline and hypothetical entries to compare results.</p>:<div className="sc-results">{selected.map(row=>{
        const result=scenarioComparison(row,baseline,scenario),o=row.offering;
        return <article className="cp-panel" key={o.id} data-scenario-result={o.id}><h3>{o.name}</h3><p>{o.institutionName} · {o.campus} · {o.intakeYear}</p><div className="sc-scores"><div><span>Baseline</span><strong>{verdict(result.baseline)}</strong><span>{result.baseline?.scoreComplete?result.baseline.score:"Not confirmed"} {result.baseline?.scoreName??""}</span></div><div><span>Hypothetical</span><strong>{verdict(result.scenario)}</strong><span>{result.scenario?.scoreComplete?result.scenario.score:"Not confirmed"} {result.scenario?.scoreName??""}</span></div></div><p className="sc-change">{result.scoreDelta===null?"No comparable score is available.":result.scoreDelta===0?"The total score is unchanged.":"Score change: "+(result.scoreDelta>0?"+":"")+result.scoreDelta+" on this institution’s scale."} {result.statusChanged?"The overall requirement result changes.":"The overall requirement result stays the same."}</p>
          {result.firstBlocker?<p className="sc-blocker"><strong>First condition to resolve:</strong> {result.firstBlocker}</p>:<p className="sc-note">Recorded academic minimums appear met. This is not an admission offer.</p>}
          {result.improvedScoreStillBlocked&&<p className="sc-blocker">The higher total still leaves a required condition unmet.</p>}
          {!!result.resolvedRequirements.length&&<details open><summary>Requirements improved</summary><ul>{result.resolvedRequirements.map(text=><li key={text}>{text}</li>)}</ul></details>}
          <details><summary>All gaps, evidence and score breakdown</summary>{row.hold&&<p>{row.hold}</p>}{result.scenario&&<><ul>{[...result.scenario.requirementsNotMet,...result.scenario.missingInformation,...result.scenario.warnings].map((text,i)=><li key={i}>{text}</li>)}</ul>{result.scenario.breakdown.map(b=><p key={b.subjectId}>{b.subjectName} · {b.mark}% · {b.included?b.points+" points":"Excluded"}</p>)}<p>{result.scenario.calculationExplanation}</p></>}<a href={o.officialCourseUrl} target="_blank" rel="noreferrer">Provider entry requirements</a><a href={"/resources/methodology#"+(o.requirements.ruleId??"admission-scores")}>Scoring method and sources</a></details></article>;
      })}</div>}
    </section>}
    {mode==="routes"&&<section className="cp-panel sc-routes"><h2 ref={resultTitle} tabIndex={-1}>Related published routes</h2><p>Use the first selected course as your reference. Suggestions describe separate entry routes; they do not promise transfers or credit recognition.</p>
      {baseline&&<div className="cp-actions" role="group" aria-label="Marks used for route checks"><button aria-pressed={routeBasis==="baseline"} onClick={()=>setRouteBasis("baseline")}>Use baseline marks</button>{scenario&&<button aria-pressed={routeBasis==="scenario"} onClick={()=>setRouteBasis("scenario")}>Use hypothetical marks</button>}<span>Checking {routeBasis==="scenario"?"hypothetical":"baseline"} marks</span></div>}
      <div className="cp-fields"><label>Province<select value={province} onChange={e=>setProvince(e.target.value)}><option value="">Any province</option>{[...new Set(rows.map(r=>r.offering.province))].sort().map(value=><option key={value}>{value}</option>)}</select></label><label>Study mode<select value={studyMode} onChange={e=>setStudyMode(e.target.value)}><option value="">Any mode</option>{[...new Set(rows.map(r=>r.offering.studyMode))].sort().map(value=><option key={value}>{value}</option>)}</select></label><label>Field<select value={field} onChange={e=>setField(e.target.value)}><option value="">Related to reference</option>{[...new Set(rows.map(r=>r.offering.studyField))].sort().map(value=><option key={value} value={value}>{subjectLabel(value)}</option>)}</select></label><label>Maximum tuition estimate (R)<input type="number" inputMode="numeric" min="0" value={budget} placeholder="No limit" onChange={e=>setBudget(e.target.value)}/></label></div>
      <p>Unknown fees are excluded when a tuition limit is set. Estimates retain their year and assumptions; accommodation and living costs are separate.</p><button onClick={()=>{setProvince("");setStudyMode("");setField("");setBudget("");}}>Clear route filters</button>
      {budgetError?<p role="alert">Enter a valid non-negative tuition limit.</p>:routeIssues.length?<p role="alert">Correct the selected mark copy before checking routes.</p>:!selected.length?<p role="status">Choose a preferred course above.</p>:!alternatives.length?<p role="status">No supported alternative matches these filters. Clear filters or browse the Free course catalogue. Missing evidence is not a rejection of your options.</p>:<><p role="status">{alternatives.length} related route{alternatives.length===1?"":"s"}</p><div className="sc-route-list">{alternatives.map(route=>{
        const o=route.selection.offering;
        return <article key={o.id}><h3>{o.name}</h3><p>{o.institutionName} · {o.province} · {o.campus} · {o.studyMode} · {o.intakeYear}</p><strong>{verdict(route.fit)}</strong><ul>{route.reasons.map(reason=><li key={reason}>{reason}</li>)}</ul><p>{o.fees.scenario?feeLabel(o):feeBaselineLabel(o)}</p>{o.fees.scenario&&<p>{o.fees.scenario.assumption}</p>}{route.lowerCost&&<p className="sc-note">Lower recorded cost on a comparable fee basis.</p>}<details open><summary>Evidence and entry limits</summary><ul>{route.missingEvidence.map((text,i)=><li key={i}>{text}</li>)}</ul>{route.fit&&<ul>{[...route.fit.requirementsNotMet,...route.fit.missingInformation].map((text,i)=><li key={i}>{text}</li>)}</ul>}{o.requirements.ruleId===null&&<p>{o.requirements.entry}</p>}</details><div className="cp-actions"><button disabled={ids.includes(o.id)||ids.length>=4} onClick={()=>choose(o.id)}>{ids.includes(o.id)?"In this plan":"Add to this plan"}</button><a href={o.officialCourseUrl} target="_blank" rel="noreferrer">Provider requirements</a><a href={"/courses/"+o.id}>Full course details</a></div></article>;
      })}</div></>}
      <p>The reviewed catalogue may not include an extended programme or TVET course for your field. <a href="/institutions">Browse provider information</a> and <a href="/resources">official prospectuses</a> for routes awaiting verification.</p>
    </section>}
    {mode==="plans"&&baseline&&<section className="cp-panel"><h2>Saved mark copies</h2><p>This plan includes {baseline.subjects.length} baseline subjects and {scenario?.subjects.length??0} hypothetical subjects. Your original profile is unchanged.</p>{allowed.marks&&<button onClick={()=>setMode("marks")}>Edit hypothetical copy</button>}</section>}
    {allowed.plans&&<PlanPanel ids={ids} baseline={baseline} scenario={scenario} preview={preview} onRestore={restore}/>}
    <p className="sc-footnote">Unsaved mark changes stay on this page and clear when you leave. Save a private plan to keep a copy across sign-ins. No marks are placed in page URLs.</p>
  </div>;
}
