import {annual,capLabel,categories,chargeNames,housing,money,newAward,range,study,type Award,type Category,type Option,type budget} from "@/lib/funding/budget";
import {label,type FundingView} from "@/lib/funding/model";
import type {BudgetData} from "@/lib/funding/budget-server";

type Result=ReturnType<typeof budget>;
type Period=Pick<Award,"amount"|"monthly"|"months">;
function Amount({title,line,update,once=false,fallback}:{title:string;line:Period;update:(value:Partial<Period>)=>void;once?:boolean;fallback?:string}){
  const value=annual(line);
  return <div className="bd-amount">
    <label>{title} (R)<input inputMode="decimal" placeholder={fallback?"Use estimate":"Unknown"} maxLength={12} autoComplete="off"
      value={line.amount} onChange={e=>update({amount:e.target.value})}/></label>
    {!once&&<label>Period<select value={line.monthly?"month":"year"} onChange={e=>update({monthly:e.target.value==="month"})}>
      <option value="year">Annual</option><option value="month">Monthly</option></select></label>}
    {line.monthly&&<label>Months<input inputMode="numeric" value={line.months} placeholder="1–12" maxLength={2} onChange={e=>update({months:e.target.value})}/></label>}
    <small>{value===null?line.amount?"Unknown · Enter a non-negative amount (up to 9 digits, 2 decimals) and 1–12 months if monthly.":fallback??"Unknown":
      "Learner-entered · "+money(value)+(once?" once off":" per year")}</small>
  </div>;
}
function Charges({keys,o,set,r}:{keys:readonly Category[];o:Option;set:(patch:Partial<Option>)=>void;r:Result}){
  const parent:Partial<Record<Category,string>>={registration:"tuition",deposit:"rent",meals:"rent"};
  return <div className="bd-fields">{keys.map(k=>{
    const line=o.charges[k];
    const edit=(patch:Partial<typeof line>)=>set({charges:{...o.charges,[k]:{...line,...patch}}});
    return <div className="bd-charge" key={k}>
      {line.included?<strong>{chargeNames[k]} · duplicate excluded</strong>:
        <Amount title={chargeNames[k]} line={line} update={edit} once={["registration","deposit","device","historical_debt"].includes(k)}
          fallback={k==="tuition"&&r.fee?r.fee.origin+" · "+range(r.fee.minCents,r.fee.maxCents):undefined}/>}
      {parent[k]&&<label className="bd-check"><input type="checkbox" checked={line.included} onChange={e=>edit({included:e.target.checked})}/>Already in {parent[k]}</label>}
    </div>;
  })}</div>;
}

function CourseCosts({o,set,r,data,year}:Props){
  const c=r.course, f=c?.fees;
  const offerings=data.courses?.filter(c=>c.intakeYear===year)??[];
  return <section><h3>Study costs</h3>
    <label>Course<select value={o.course} onChange={e=>set({course:e.target.value,
      awards:o.awards.map(a=>({...a,verified:false}))})}>
      <option value="">Enter my own costs</option>
      {offerings.map(c=><option key={c.id} value={c.id}>{c.name} · {c.institutionName} · {c.campus}</option>)}
    </select></label>
    {!offerings.length&&<p>No matching courses for this year. Enter your own figures below.</p>}
    {c&&f&&<div className="bd-source">
      <strong>{c.name} · {c.institutionName} · {c.campus}</strong>
      <p><a href={f.sourceUrl} target="_blank" rel="noreferrer">Fee source</a> · {f.year} · checked {c.checked??"date unknown"} · {f.publishedRange?"Published range "+range(f.publishedRange.minCents,f.publishedRange.maxCents):
        f.publishedEstimateCents!==null?"Published estimate "+money(f.publishedEstimateCents):"Amount unknown"}</p>
      <p>{f.scope} {f.inclusions}</p>
      <p>{r.fee?r.fee.origin+" for "+year+" · "+range(r.fee.minCents,r.fee.maxCents):"No figure for this period. Enter your own quote."} {f.scenario?.year===year&&f.scenario.assumption}</p>
      <a href={f.quoteUrl} target="_blank" rel="noreferrer">Request a quote</a>
      {o.charges.tuition.amount&&<p><strong>Your tuition override takes priority.</strong> Clear it to use the available figure.</p>}
    </div>}
    <Charges keys={study} o={o} set={set} r={r}/>
  </section>;
}
function Residence({o,set,r}:Props){
  return <section><h3>Residence and travel</h3>
    <p>Use a residence quote or your own living costs. Record placement and funding separately.</p>
    <div className="bd-fields">
      <label>Residence or arrangement<input autoComplete="off" placeholder="e.g. Living at home" maxLength={90} value={o.residence} onChange={e=>set({residence:e.target.value,eligible:"unknown",place:"unknown",accredited:"unknown"})}/></label>
      {([["eligible","Eligible to apply"],["place","Place confirmed"],["accredited","Recognised by funder"]] as const).map(([k,title])=>
        <label key={k}>{title}<select value={o[k]} onChange={e=>set({[k]:e.target.value})}>
          <option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No</option></select></label>)}
    </div>
    <Charges keys={housing} o={o} set={set} r={r}/>
  </section>;
}
function Awards({o,set,r,data,year}:Props){
  function edit(i:number,patch:Partial<Award>){
    set({awards:o.awards.map((a,j)=>j===i?{...a,...patch}:a)});
  }
  return <section><h3>Funding allocations</h3>
    <p>Add each award once per covered category. Use the same award name for the same letter. Only confirmed non-repayable funding can reduce your gap.</p>
    {!data.funds?.length&&<p>No listings available. Use the amounts and limits in your own letter.</p>}
    {o.awards.map((a,i)=>{
      const f=data.funds?.find(f=>f.id===a.fund),loan=f?.fundingType==="student_loan";
      const row=r.rows[i];
      function selectFund(fund?:FundingView){
        edit(i,{...newAward(fund?.id),state:fund?.fundingType==="student_loan"?"loan":"pending",
          component:categories.find(k=>fund?.coverage[k]==="conditional")??"tuition"});
      }
      return <fieldset key={i}><legend>Allocation {i+1}</legend>
        <div className="bd-fields">
          <label>Provider / award<select value={a.fund} onChange={e=>selectFund(data.funds?.find(f=>f.id===e.target.value))}>
            <option value="">My own award letter</option>
            {data.funds?.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
          </select></label>
          {!a.fund&&<label>Award name<input value={a.name} maxLength={100} autoComplete="off" onChange={e=>edit(i,{name:e.target.value,verified:false})}/></label>}
          <label>Permitted cost<select value={a.component} onChange={e=>edit(i,{component:e.target.value as Category,verified:false})}>
            {categories.map(k=><option key={k} value={k}>{chargeNames[k]}{f?" · "+label(f.coverage[k]??"unconfirmed"):""}</option>)}
          </select></label>
          <label>Funding evidence<select disabled={loan} value={row.state} onChange={e=>edit(i,{state:e.target.value as Award["state"],verified:false})}>
            <option value="pending">Potential award</option><option value="confirmed">Confirmed letter</option><option value="loan">Loan / repayable</option>
          </select></label>
          <Amount title="Allocation" line={a} update={p=>edit(i,{...p,verified:false})}/>
          {row.state==="confirmed"&&<label>Combining awards<select value={a.overlap} onChange={e=>edit(i,{overlap:e.target.value as Award["overlap"]})}>
            <option value="unknown">Terms unknown</option><option value="exclusive">Cannot combine</option><option value="permitted">Provider permits this combination</option>
          </select></label>}
        </div>
        {f&&<div className="bd-source">
          <a href={"/bursaries/"+f.id+(r.course?"?programme="+r.course.programmeId:"")} target="_blank" rel="noreferrer">{f.name} · Check funding fit</a>
          <p>{label(f.fundingType)} · funding year {f.fundingYear??"unknown"} · <a href={f.officialSourceUrl} target="_blank" rel="noreferrer">Source</a> checked {f.checkedOn}</p>
          <p>{f.limits.length?"Published limits · "+f.limits.map(capLabel).join(" / "):"Published limits unknown. Check the award letter."}</p>
          {!categories.some(k=>f.coverage[k]==="conditional")&&<p className="bd-warn">No supported charge is mapped for this listing. Check the provider’s terms separately.</p>}
          <p>{f.cofunding==="not_confirmed"?"Co-funding terms unknown.":f.cofunding}</p>
          {!!row.fit?.missing.length&&<details><summary>Conditions to verify</summary><ul>{row.fit.missing.map((m,j)=><li key={j}>{m}</li>)}</ul></details>}
        </div>}
        {row.state==="confirmed"&&<label className="bd-check"><input type="checkbox" checked={a.verified} onChange={e=>edit(i,{verified:e.target.checked})}/>
          My letter confirms this amount for this option in {year}, including all limits and conditions.</label>}
        {row.reasons.length>0&&<p className="bd-warn">Excluded from confirmed aid. {row.reasons.join(" ")}</p>}
        <button type="button" onClick={()=>set({awards:o.awards.filter((_,j)=>j!==i)})}>Remove allocation</button>
      </fieldset>;
    })}
    <button type="button" onClick={()=>set({awards:[...o.awards,newAward()]})}>Add funding allocation</button>
  </section>;
}
type Props={o:Option;set:(patch:Partial<Option>)=>void;r:Result;data:BudgetData;year:number};
export function Inputs(props:Props&{second:boolean}){
  const v=props.second?props.data.view:"budget";
  return <>
    {v==="funding"||v==="residence"?<p>Study costs are shared. Edit them in option A.</p>:<CourseCosts {...props}/>}
    {v!=="funding"&&<Residence {...props}/>}
    {v!=="residence"?<Awards {...props}/>:<p>Funding uses the same letters as A. Only compare residences covered by these terms. Recheck recognition for each one.</p>}
  </>;
}
