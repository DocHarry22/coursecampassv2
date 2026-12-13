"use client";
import { useId, useRef } from "react";
import { CalendarDays, Check, Columns2, FileCheck2, LockKeyhole, X } from "lucide-react";
import {featuresFor} from "@/lib/access/registry";
import { learnerFeatures as catalogue, type LearnerFeatureId as ID } from "@/lib/learner-features";
import { getFeatureAccess, ids, planInfo, tiers, type Access } from "@/lib/access/policy";
import { freeAlternative, toolAction } from "@/lib/access/tool-actions";
import { destination, notes, releaseText } from "@/lib/access/directory";

export function FeatureGate({id,access,compact=false}:{id: ID; access: Access & {simulation?: boolean};compact?:boolean}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const learnerFeatures=access.policy?featuresFor(access.policy):catalogue;
  const feature = learnerFeatures[id];
  const result = getFeatureAccess(access,id);
  const plan = planInfo(result.minimumPlan);
  const previous = tiers[tiers.indexOf(plan.id)-1];
  const planned = result.status === "planned";
  const Icon = plan.id === "plus" ? Columns2 : plan.id === "pro" ? CalendarDays : FileCheck2;
  const label = releaseText[result.status];
  const auth=result.reason==="AUTH_REQUIRED";
  const { action, href } = toolAction(access, id);
  const alternative = freeAlternative(id);
  if (access.policy?.rules[id].unassigned && !result.allowed) return <p>{feature.title} is off the plan catalogue.</p>;
  if (action === "signin" && access.simulation) return <p>Exit preview to sign in.</p>;
  if ((action === "open" || action === "signin") && href)
    return <a className={compact ? "pa-link" : "pa-action"} href={href}>{auth ? "Sign in to open" : "Open"} {feature.title}</a>;
  if (action === "retry")
    return <p role="status">{feature.title} is temporarily unavailable. Try again later.</p>;
  if (access.degraded && planned) return <p>{feature.title} · Planned</p>;
  function dismiss(){
    const el=dialog.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return el.close();
    el.classList.add("pa-leaving");
    setTimeout(()=>{el.close();el.classList.remove("pa-leaving");},140);
  }
  const button = <button type="button" className={compact?"pa-link":"pa-action"} onClick={()=>dialog.current?.showModal()}
    aria-haspopup="dialog">{!result.included && <LockKeyhole size={16} aria-hidden/>}{planned?"View plans and timing":result.status==="preview"?"About this preview":"View plan options"}</button>;
  return <>
    {compact ? button : <article className="pa-card">
      <div className="pa-art" aria-hidden><i/><i/><i/><span><Icon size={26}/></span></div>
      <div><span className="pa-tag">{plan.name} · {label}</span><h3>{feature.title}</h3><p>{feature.description}</p></div>{button}
    </article>}
    <dialog className="pa-modal" ref={dialog} aria-labelledby={title} onCancel={e=>{e.preventDefault();dismiss();}}
      onClick={e=>{if(e.target===e.currentTarget)dismiss();}}>
      <div className="pa-body">
        <button type="button" className="pa-close" aria-label="Close" onClick={dismiss}><X/></button>
        <span className="pa-tag"><Icon size={19}/> {label}</span>
        <h2 id={title}>{feature.title}</h2><p>{feature.description}</p>
        <div className="pa-cost"><div><small>Current access</small><strong>{access.signedIn?planInfo(access.plan).name:"Guest"}</strong></div>
          <div><small>Minimum plan</small><strong>{plan.name} · R{plan.monthlyRand}/month</strong></div></div>
        <ul>{previous && <li><Check size={17}/>Everything in {planInfo(previous).name}</li>}
          {[id,...ids.filter(other=>other!==id && !access.policy?.rules[other].unassigned && learnerFeatures[other].minimumPlan===plan.id).slice(0,2)].map(key=>
            <li key={key}><Check size={17}/>{learnerFeatures[key].title} · {releaseText[learnerFeatures[key].status]}</li>)}</ul>
        <p>{planned?"This tool is still in development. You can keep using the free tools.":notes[id]} {result.included?"Your plan already includes this feature when released.":"Registering interest does not start a subscription or grant access."}</p>
        <p>No payment is taken. Your saved courses, marks and applications stay in your account.</p>
        {auth && href && !access.simulation && <a className="pa-action" href={href}>Sign in to check my access</a>}
        {!result.included && plan.id!=="free" && !access.simulation && <a className="pa-action" href={"/contact?type=pricing&plan="+plan.id}>Register interest in {plan.name}</a>}
        <a className="pa-link" href={destination(alternative)}>Free alternative · {learnerFeatures[alternative].title}</a>
        <div className="pa-row"><a className="pa-link" href="/pricing#compare-plans">Compare all plans</a>
          <button className="pa-link" type="button" onClick={dismiss}>Not now</button></div>
      </div>
    </dialog>
  </>;
}
