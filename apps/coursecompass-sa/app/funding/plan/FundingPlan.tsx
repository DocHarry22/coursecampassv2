"use client";
import {useRef,useState} from "react";
import {learnerFeatures} from "@/lib/learner-features";
import {destination} from "@/lib/access/directory";
import {annual,alternative,blank,budget,categories,chargeNames,example,features,money,range,type Option,type View} from "@/lib/funding/budget";
import type {BudgetData} from "@/lib/funding/budget-server";
import {Inputs} from "./Inputs";

function workspace(course="",fund="",demo=false,sources?:BudgetData["funds"]){
  const budget=demo?example():blank(course,fund);
  const provider=sources?.find(f=>f.id===fund);
  if(provider&&budget.awards[0]){
    budget.awards[0].component=categories.find(k=>provider.coverage[k]==="conditional")??"tuition";
    if(provider.fundingType==="student_loan")budget.awards[0].state="loan";
  }
  const costs=demo?example():blank();
  const residence=demo?example():blank();
  const funding=demo?example():blank();
  if(demo){
    costs.charges.tuition.amount="65000";
    residence.residence="Example Court";
    residence.charges.accommodation.amount="2500";
    funding.awards[0].state="pending";
    funding.awards[0].name="Example pending award";
  }
  return {budget,costs,residence,funding};
}
const subtitles={budget:"Enter your study costs and any funding you have in writing.",
  costs:"Compare two courses, each with its own costs and confirmed funding.",
  funding:"Compare two funding packages against the same course and living costs.",
  residence:"Compare two living arrangements with the same study costs and funding terms."};
const names={budget:"My budget",costs:"Study costs",funding:"Funding",residence:"Residence"};

type Result=ReturnType<typeof budget>;
function Summary({r,o,index,view,active,onEdit}:{r:Result;o:Option;index:number;view:View;active:boolean;onEdit:()=>void}){
  const {low,high}=r;
  const hasCosts=Object.keys(low.remaining).length>0;
  const known=(key:"costCents"|"confirmedCents"|"shortfallCents")=>hasCosts?range(low[key],high[key]):"Unknown";
  const side=index?"B":"A";

  return <article className="bd-result" data-active={active} data-complete={r.complete}>
    <div className="bd-row"><strong>{view==="budget"?"My budget":"Option "+side}</strong>
      {view!=="budget"&&<button type="button" aria-pressed={active} onClick={onEdit}>Edit {side}</button>}</div>
    <p>{r.course?r.course.name+" · "+r.course.institutionName:"Custom costs"} · {o.residence||"Residence unspecified"}</p>
    <div aria-live="polite" aria-atomic="true">
      <small>{!hasCosts?"Enter costs to start":r.complete?"Estimated uncovered":"Incomplete · uncovered on known costs"}</small>
      <strong className="bd-gap">{known("shortfallCents")}</strong>
      {hasCosts&&<p>Estimated {known("costCents")} − applied aid {known("confirmedCents")}</p>}
    </div>
    {view==="residence"&&<p>Estimated rent still due · {low.remaining.accommodation===undefined?"Unknown":range(low.remaining.accommodation,high.remaining.accommodation)}
      <br/>Eligible · {o.eligible} / Place · {o.place} / Recognised · {o.accredited}</p>}
    {!!r.unknown.length&&<p className="bd-warn">Unknown · {r.unknown.map(k=>chargeNames[k]).join(", ")}</p>}
    {!!r.skipped.length&&<p>Already included · {r.skipped.map(k=>chargeNames[k]).join(", ")}</p>}
    {r.rows.map((row,i)=><p key={i}>{row.provider||o.awards[i].name||"Allocation "+(i+1)} · {chargeNames[o.awards[i].component]} · {row.state==="loan"?"Loan excluded":row.state==="pending"?"Potential only":row.reasons.length?"Held for review":"Confirmed before caps"} · {row.amount===null?"Unknown":"Learner-entered "+money(row.amount)}</p>)}
    {hasCosts&&<details><summary>Annual breakdown</summary>
      <p>Cost → uncovered after caps</p>
      {categories.map(k=>{
        if(low.remaining[k]===undefined)return null;
        const fee=k==="tuition"&&!o.charges.tuition.amount?r.fee:null;
        const value=annual(o.charges[k]);
        return <p key={k}>{chargeNames[k]} · {fee?fee.origin+" "+range(fee.minCents,fee.maxCents):"Learner-entered "+money(value!)} → {range(low.remaining[k],high.remaining[k])}</p>;
      })}
    </details>}
  </article>;
}

export function FundingPlan({initial,course,fund,missing}:{initial:BudgetData;course?:string;fund?:string;missing:boolean}){
  const [data,update]=useState(initial);
  const [period,setPeriod]=useState(initial.courses?.find(c=>c.id===course)?.intakeYear??2027);
  const [demo,setDemo]=useState(false);
  const [plans,save]=useState<Record<string,ReturnType<typeof workspace>>>(()=>({[period]:workspace(course,fund,false,initial.funds)}));
  const [second,select]=useState(false);
  const [busy,check]=useState(false),[retry,failed]=useState<View|null>(null);
  const editor=useRef<HTMLHeadingElement>(null);
  const {view}=data,year=demo?2027:period;
  const key=demo?"demo":String(year);
  const options=plans[key]??workspace("","",demo);
  const base=options.budget;
  const list=view==="budget"?[base]:[base,alternative(view,base,options[view])];
  const results=list.map(o=>budget(o,year,data.courses??[],data.funds??[]));
  const selected=second&&view!=="budget"?1:0;
  function set(patch:Partial<Option>){
    const id=selected?view:"budget";
    const next={...options,[id]:{...options[id],...patch}};
    if(id==="budget"&&patch.course!==undefined&&patch.course!==base.course){
      next.funding={...next.funding,awards:next.funding.awards.map(a=>({...a,verified:false}))};
    }
    save({...plans,[key]:next});
  }
  async function open(next:View){
    if(busy)return;
    check(true);failed(null);
    try{
      const response=await fetch("/api/v1/funding/budget/"+next,{cache:"no-store",signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw Error();
      const {data:fresh}=await response.json() as {data:BudgetData};
      if(fresh.view!==next||!fresh.views.includes(next))throw Error();
      update(fresh);
      select(false);
      history.replaceState(history.state,"",destination(features[next]));
    }catch{failed(next);}finally{check(false);}
  }
  function edit(i:number){
    select(i===1);
    requestAnimationFrame(()=>editor.current?.focus());
  }
  const title=view==="budget"?"Build a free budget":learnerFeatures[features[view]].title;
  return <>
    <div className="bd-top">
      <a href="/product?goal=funding&q=affordability">Affordability tools</a>
      <span>{data.simulation?"Read-only plan preview · ":""}ZAR · {year} academic year</span>
    </div>
    <h1>{title}</h1><p>{subtitles[view]} Your entries stay in this page and clear when you leave or reload.</p>
    <nav aria-label="Budget views">{data.views.map(v=><button key={v} disabled={busy} type="button" aria-pressed={view===v} onClick={()=>open(v)}>{names[v]}</button>)}
      {data.views.length<4&&<a href="/product/affordability">Check comparison access</a>}</nav>
    <div className="bd-controls">
      <label>Academic year<select value={year} disabled={demo} onChange={e=>{setPeriod(Number(e.target.value));select(false);}}>
        {[2026,2027,2028].map(y=><option key={y}>{y}</option>)}</select></label>
      <button type="button" onClick={()=>{setDemo(!demo);select(false);}}>{demo?"Return to my figures":"Try the worked example"}</button>
    </div>
    {demo&&<p className="bd-source"><strong>Illustrative starting figures.</strong> R60,000 tuition, R3,000 rent for ten months and R40,000 confirmed tuition funding. Other costs start at zero. Your own entries are separate.</p>}
    {busy&&<p role="status">Checking access…</p>}
    {retry&&<p className="bd-warn" role="alert">Couldn’t open {names[retry]}. Check your connection and plan. Entries kept. <button onClick={()=>open(retry)}>Try again</button></p>}
    {(!data.courses?.length||!data.funds?.length)&&<p role="alert">Some listings are unavailable. Your own figures still work. <button onClick={()=>open(view)}>Retry listings</button></p>}
    {missing&&<p>The linked option could not be matched. Select a listed option or enter your own costs.</p>}
    <div className="bd-results" id="budget-results">
      {list.map((o,i)=><Summary key={i} r={results[i]} o={o} view={view} index={i} active={selected===i} onEdit={()=>edit(i)}/>)}
    </div>
    {results.length===2&&results.every(r=>r.complete)&&<p className="bd-delta">
      Estimated difference in uncovered costs (B − A) · {range(results[1].low.shortfallCents-results[0].high.shortfallCents,results[1].high.shortfallCents-results[0].low.shortfallCents)}
    </p>}
    <details className="bd-help"><summary>How the gap is calculated</summary>
      <p>Annual costs = once-off charges + annual figures + monthly amounts × months paid. Each confirmed allocation is limited to the uncovered category and the remaining provider caps, in entry order. Only overlapping awards with confirmed compatible terms can be combined.</p>
      <p>Estimated uncovered = annual costs − confirmed funding applied. Both ends of a fee range are calculated separately. Missing prices leave a subtotal. Potential awards and loans stay separate. No result confirms an award, a place or provider approval.</p>
      <a href="/resources/methodology#funding-gap" target="_blank" rel="noreferrer">Read the methodology</a>
    </details>
    <div className="bd-panel">
      <h2 tabIndex={-1} ref={editor}>{view==="budget"?"My figures":"Option "+(selected?"B":"A")+" · "+names[view]}</h2>
      <p>Enter rand amounts for {year}. Leave unknown costs blank. Enter 0 only when nothing is payable. Use a decimal point or comma and no thousands separators.</p>
      <Inputs key={key+view+selected} o={list[selected]} set={set} r={results[selected]} data={data} year={year} second={!!selected}/>
      <div className="bd-end"><a href="#budget-results">Review totals</a>
        {view!=="budget"&&<button onClick={()=>edit(selected?0:1)}>Edit option {selected?"A":"B"}</button>}
        <a href="/bursaries" target="_blank" rel="noreferrer">Find funding routes</a></div>
    </div>
  </>;
}
