import Link from "next/link";
import type { Metadata } from "next";
import { CalendarDays, ChevronDown, ExternalLink, SlidersHorizontal } from "lucide-react";
import { chatGPTSignInPath } from "@/app/chatgpt-auth";
import { catalogueAccess } from "@/lib/access/catalogue";
import { toolAction } from "@/lib/access/tool-actions";
import { categories, states, zone, type Listing } from "@/lib/deadlines/model";
import { board, checked } from "@/lib/deadlines/server";
import { filterDates, path, readDates, urlFor } from "@/lib/deadlines/filters";
import { Watch } from "./Watch";
import "./dates.css";

export const dynamic="force-dynamic";
export const metadata: Metadata = {
  title:"Check application dates",
  description:"Filter South African course, residence, TVET and funding dates and check the original provider notices.",
  alternates:{canonical:path},
};

function display(d:string) {
  const [year,month,date]=d.split("-");
  return date+" "+["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(month)-1]+" "+year;
}
function stamp(d?:string|null,at?:string|null,tz=zone) {
  if(!d) return "Not stated";
  if(!at) return display(d)+" · time not stated";
  const time=(timeZone:string)=> new Intl.DateTimeFormat("en-GB",{timeZone,day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(at));
  return time(zone)+" SAST"+(tz!==zone?" ("+time(tz)+" "+tz+")":"");
}

function Select({name,label,choices,value,all}:{name:string;label:string;choices:Record<string,string>;value:string;all:string}) {
  return <label className={"dates-"+name}>{label}
    <select name={name} defaultValue={value}>
      <option value="">{all}</option>
      {value && !Object.hasOwn(choices,value) && <option value={value}>{value}</option>}
      {Object.entries(choices).map(([k,v])=><option key={k} value={k}>{v}</option>)}
    </select><ChevronDown aria-hidden size={17}/>
  </label>;
}
const options=(values:string[])=>Object.fromEntries([...new Set(values)].sort().map(v=>[v,v]));

function Guidance({last}:{last:string}) {
  return <aside className="dates-note"><h2>Check directly with the provider</h2>
    <p>Last source review on file · {display(last)}. Confirm the intake, campus and applicant group. Check housing separately and leave time for documents.</p>
    <div className="dates-links">
      <a href="https://www.wits.ac.za/study-at-wits/financial-aid-and-scholarships-administration/" rel="noreferrer">Wits financial aid</a>
      <a href="https://www.ul.ac.za/advance-your-leadership-career-at-the-university-of-limpopo/" rel="noreferrer">Limpopo admissions</a>
      <a href="https://www.su.ac.za/en/students/private-accommodation" rel="noreferrer">Stellenbosch housing</a>
      <a href="https://bccollege.co.za/" rel="noreferrer">Buffalo City TVET</a>
    </div>
  </aside>;
}

function WindowDates({r}:{r:Listing}) {
  if(r.state==="conflicting") return <p className="dates-warning">Sources disagree. {r.allClosingsPast
    ? "All listed closing dates have passed. Ask the provider about late applications."
    : "Confirm the date with the provider before relying on it."}</p>;
  if(r.sourceChanged && r.state!=="closed") return <p className="dates-warning">Review due. The provider’s notice changed. Check the official source for dates before you apply.</p>;
  if(r.review && r.state!=="closed") return <p className="dates-warning">Review due. Check the official notice for changes.</p>;
  const open=r.openingDate && <div><dt>Opens</dt><dd>{stamp(r.openingDate,r.opensAt,r.timezone)}</dd></div>;
  const close=r.closingDate && <div><dt>Closes</dt><dd>{stamp(r.closingDate,r.closesAt,r.timezone)}</dd></div>;
  return <>
    <dl>{r.state==="opening"?<>{open}{close}</>:<>{close}{open}</>}</dl>
    {!open && close && r.current && <p>Opening date not confirmed here.</p>}
    {!open && !close && <p>{r.state==="closed"?"No closing date on file.":"No date confirmed."}</p>}
  </>;
}

type Access=Awaited<ReturnType<typeof catalogueAccess>>;
function RecordCard({r,access,back}:{r:Listing;access:Access;back:string}) {
  const watch=toolAction(access,"funding_watch");
  // Keep evidence for every displayed boundary, even when a newer source only names a close.
  const visible=r.sources.filter(s=>r.state==="conflicting" || s.checked===r.checked ||
    (s.openingDate && !r.sources.some(t=>t.checked>s.checked && t.openingDate)) ||
    (s.closingDate && !r.sources.some(t=>t.checked>s.checked && t.closingDate)) || s.opensAt || s.closesAt);
  const sources=visible.filter((s,i,a)=>a.findIndex(t=>t.source===s.source && (r.state!=="conflicting"
    || (s.closingDate===t.closingDate && s.openingDate===t.openingDate && s.closesAt===t.closesAt && s.opensAt===t.opensAt)))===i);
  const conflict=r.state==="conflicting";
  const target="/corrections?deadline="+encodeURIComponent(r.id);
  return <article className="dates-card" data-record={r.id} data-state={r.state} id={r.id}>
    <div className="dates-facts">
      <div className="dates-tags"><strong>{states[r.state]}</strong> {categories[r.category]} · {r.intake} {r.term}</div>
      <h3>{r.title}</h3>
      <p>{r.provider}{r.campus && " · "+r.campus}</p>
      <p>{r.id.startsWith("cc-funding-") ? r.summary || r.applicant : r.applicant}</p>
      {!r.id.startsWith("cc-funding-") && r.summary && !conflict && <p className="dates-small">{r.summary}</p>}
    </div>
    <div className="dates-window"><WindowDates r={r}/>
      {r.watch && !access.simulation && <>
        {watch.action==="open" && <Watch filters={r.watch}/>}
        {watch.action==="signin" && <a href={chatGPTSignInPath(back+"#"+r.id)} target="_top">Sign in to watch · Free</a>}
        {watch.action==="retry" && <a href={back}>Retry account check</a>}
      </>}
    </div>
    <div className="dates-source">
      {sources.map((s,i)=><div key={i}>
        {conflict && <p>Opens {stamp(s.openingDate,s.opensAt,s.timezone)}<br/>Closes {stamp(s.closingDate,s.closesAt,s.timezone)}</p>}
        <a href={s.source} rel="noreferrer" target="_blank" aria-label={"Official source for "+r.title+" · "+new URL(s.source).hostname}>
          {sources.length===1?"Official source":new URL(s.source).hostname.replace(/^www\./,"")} <ExternalLink size={15} aria-hidden/></a>
        <p className="dates-small">Checked {display(s.checked)}</p>
      </div>)}
      {r.current && toolAction(access,"personal_deadline_calendar").action==="open" && <a href={"/calendar?date="+encodeURIComponent(r.id)}>Find in my calendar</a>}
      <a className="dates-report" href={target} aria-label={"Report a correction for "+r.title}>Report a correction</a>
    </div>
  </article>;
}

export default async function ApplicationDeadlinesPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const params=new URLSearchParams();
  for (const [k,v] of Object.entries(await searchParams)) if(typeof v==="string") params.set(k,v);
  const f=readDates(params);
  const [data,access]=await Promise.all([board().catch(()=>null),catalogueAccess()]);
  const key=params.get("record");
  const list=(data?.list ?? []).filter(r=>!key||key===r.id);
  const filtered=filterDates(list,f);
  const current=filtered.filter(r=>r.current).length;
  const wider={...f,from:"",to:"",state:"",page:""};
  const notices=filterDates(list,wider);
  const tvet=f.category==="tvet" && notices.length>0;
  const size=9;
  const total=Math.ceil(filtered.length/size);
  const page=Math.min(Number(f.page)||1,total||1);
  const results=filtered.slice((page-1)*size,page*size);
  const invalid=f.from && f.to && f.from>f.to;
  const track=toolAction(access,"manual_application_tracker");
  return <div className="dates">
    <div className="dates-hero"><div className="dates-shell">
      <div><span><CalendarDays size={18} aria-hidden/> Application planning</span>
        <h1>Check application dates</h1>
        <p>Find your intake and check the provider’s notice. All public dates are free.</p>
      </div>
      {data && current>0 && <a className="dates-total" href="#results"><span><b>{current}</b> verified {current===1?"window":"windows"}</span><span>Current or upcoming</span></a>}
    </div></div>
    <div className="dates-shell dates-body">
      {key&&<p className="dates-note">Linked notice · <a href="/application-deadlines">All public dates</a></p>}
      {!data && <div role="alert" className="dates-note"><h2>Dates temporarily unavailable</h2>
        <p>We couldn’t check all sources. Your filters are still here.</p><a href={urlFor(f)}>Try again</a></div>}
      {(!data || !data.current) && <Guidance last={data?.latest ?? checked}/>}
      <form className="dates-filters" method="get" action={path+"#results"} aria-label="Filter application dates">
        <Select label="Provider" name="provider" choices={options(list.map(r=>r.provider))} value={f.provider} all="All providers"/>
        <Select label="Category" name="category" choices={categories} value={f.category} all="All"/>
        <Select label="Intake" name="intake" choices={options(list.map(r=>String(r.intake)))} value={f.intake} all="All years"/>
        <Select label="Status" name="state" choices={states} value={f.state} all="All statuses"/>
        <label>From<input type="date" name="from" defaultValue={f.from}/></label>
        <label>To<input type="date" name="to" defaultValue={f.to}/></label>
        <div className="dates-actions"><button type="submit"><SlidersHorizontal size={16} aria-hidden/> Filter dates</button>
          <a href={path}>Clear filters</a></div>
        <p>Match either opening or closing dates, inclusive. Times are shown in South African Standard Time (SAST) unless noted.</p>
      </form>
      <section id="results" tabIndex={-1} aria-labelledby="date-results">
        <div className="dates-heading">
          <h2 id="date-results">{data?filtered.length+" result"+(filtered.length===1?"":"s"):"Check again shortly"}</h2>
          {data && <span>{!f.state && !f.from && !f.to && "All statuses · "}Last review {display(data.latest)}</span>}
        </div>
        {access.simulation && <p>Read-only preview. Exit preview to save a watch or submit a correction.</p>}
        {tvet && !invalid && !notices.some(r=>r.current) && <p className="dates-note">
          No current or upcoming TVET dates verified for this selection. Check the campus notice for available places.
        </p>}
        {data && !invalid && !results.length && <div className="dates-note" role="status"><h3>No dates match these filters</h3>
          <p>Try a wider date range or remove a filter. Dates without a day won’t appear in a date range.</p>
          <div className="dates-links">
            {!!notices.length && (f.provider || f.category || f.intake) && <a href={urlFor(wider)+"#results"}>View {tvet?"TVET ":""}notices for this selection</a>}
            <a href={path}>Show all dates</a>
          </div></div>}
        {invalid && <div className="dates-note" role="alert">Choose a “To” date on or after the “From” date. <a href={urlFor({...f,to:"",page:""})}>Clear the end date</a></div>}
        {!invalid && results.map(r=><RecordCard key={r.id} r={r} access={access} back={urlFor(f)}/>)}
        {total>1 && <nav className="dates-pages" aria-label="Date results">
          {page>1 && <a rel="prev" href={urlFor({...f,page:String(page-1)})+"#results"}>Previous</a>}
          <span>Page {page} of {total}</span>
          {page<total && <a rel="next" href={urlFor({...f,page:String(page+1)})+"#results"}>Next</a>}
        </nav>}
      </section>
      <aside className="dates-note"><h2>Keep your own deadline plan</h2>
        <p>Track applications manually after signing in. Free watches on supported funding routes give in-app updates when the monitor records an event. Sign in to keep a private task list.</p>
        <div className="dates-links">
          <a href="/calendar?view=tasks">Free manual tasks</a><a href="/calendar">Application calendar</a>
          {track.href && !access.simulation && <a href={track.href}>{track.action==="signin"?"Sign in to track applications":"Track applications"}</a>}
          <Link href="/bursaries">Browse funding</Link><a href="/product/application-tracker">How tracking works</a>
        </div>
      </aside>
    </div>
  </div>;
}
