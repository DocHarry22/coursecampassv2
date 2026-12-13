import {FeatureGate} from "@/app/components/access/FeatureGate";
import {catalogueAccess} from "@/lib/access/catalogue";
import {getFeatureAccess,planInfo} from "@/lib/access/policy";
import {getApiAccountForRead} from "@/lib/server-auth";
import {learnerFeatures} from "@/lib/learner-features";
import {labels,modes,pathFor,type Mode} from "@/lib/calendar/model";
import {accountTag} from "@/lib/calendar/server";
import {Planner} from "./Planner";
import "./calendar.css";

export const dynamic="force-dynamic";
export const metadata={title:"Application calendar and tasks",robots:{index:false,follow:false}};
export default async function CalendarPage({searchParams}:{searchParams:Promise<{view?:string;date?:string}>}){
  const params=await searchParams;
  const mode:Mode=typeof params?.view==="string"&&Object.hasOwn(modes,params.view)?params.view as Mode:"agenda";
  const target=typeof params?.date==="string"&&/^cc-[a-z0-9-]{1,230}$/.test(params.date)?params.date:"";
  const access=await catalogueAccess(),id=modes[mode],decision=getFeatureAccess(access,id);
  const user=decision.allowed?await getApiAccountForRead().catch(()=>null):null;
  const allowed=(v:Mode)=>getFeatureAccess(access,modes[v]).allowed;
  const feature=learnerFeatures[id];
  return <div className="cal" data-view={mode} data-decision={decision.reason} data-policy={access.policy.version}>
    <div className="cal-row"><a href="/product/application-tracker">Application planning</a><a href="/alerts">Manage alerts</a><a href="/application-deadlines">Public dates</a></div>
    <header><span>{access.benefits.includes(id)?"Account benefit":planInfo(decision.minimumPlan).name} · {decision.status} · South Africa</span>
      <h1>{mode==="tasks"?"My manual tasks":feature.title}</h1>
      <p>{mode==="tasks"?"Keep your own next actions, due dates and notes. Your tasks remain available on Free.":feature.description}</p>
    </header>
    <nav aria-label="My application plan">
      {(Object.keys(modes) as Mode[]).filter(v=>allowed(v)||v===mode||v==="tasks").map(v=>
        <a key={v} href={pathFor(v)} aria-current={v===mode?"page":undefined}>{labels[v]}</a>)}
      {!allowed("agenda")&&mode!=="agenda"&&<a href="/product?goal=apply&q=calendar">Planning access</a>}
    </nav>
    {!decision.allowed?<section className="cal-panel">
      {mode==="tasks"&&decision.reason==="AUTH_REQUIRED"&&!access.simulation?
        <a target="_top" href={"/signin-with-chatgpt?return_to="+encodeURIComponent(pathFor(mode))}>Sign in to add a task</a>:
        <FeatureGate id={id} access={access}/>}
      {!access.signedIn&&!access.simulation&&mode!=="tasks"&&decision.reason==="AUTH_REQUIRED"&&
        <p><a target="_top" href={"/signin-with-chatgpt?return_to="+encodeURIComponent(pathFor(mode))}>Sign in to check access</a></p>}
      <p>Enquiries do not grant access. <a href="/product/application-tracker">Track applications free</a></p>
    </section>:!user?<p role="alert">We couldn’t confirm this account. <a href={pathFor(mode)}>Try again</a></p>:
      <Planner key={mode} owner={await accountTag(user.id)} mode={mode} target={target} timeline={allowed("timeline")}/>}
    <footer><strong>Only you can record your progress.</strong> A portal visit, saved task or completed list never confirms an official submission.
      <div><a href="/dashboard?view=applications">Course tracker</a> · <a href="/funding/tracker">Funding tracker</a> · <a href="/applications/simulation?kind=course">Fictional practice</a></div></footer>
  </div>;
}
