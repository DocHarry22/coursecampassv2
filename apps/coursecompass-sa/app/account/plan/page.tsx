import {DataControls} from "./DataControls";
import { requireAppUser } from "@/lib/server-auth";
import { getUserEntitlements } from "@/lib/access/server";
import { getFeatureAccess, getUpgradeOptions, ids, planInfo, includesPlan } from "@/lib/access/policy";
import { destination, notes, releaseText } from "@/lib/access/directory";
import { featuresFor } from "@/lib/access/registry";
import {clientAccess} from "@/lib/access/server";
import { FeatureGate } from "@/app/components/access/FeatureGate";
export const dynamic="force-dynamic";
export const metadata={title:"My plan",robots:{index:false,follow:false}};
export default async function Plan(){
  const user=await requireAppUser("/account/plan");
  const a=await getUserEntitlements(user);
  const plan=planInfo(a.plan),learnerFeatures=featuresFor(a.policy),access={...clientAccess(a),simulation:!!user.preview};
  const active=ids.filter(id=>getFeatureAccess(a,id).allowed);
  const previous=a.history[1]?.status==="active"?a.history[1].plan:"free";
  return <section className="pa-wrap" data-policy={a.policy.version}>
    <a href="/dashboard" className="pa-link">Student dashboard</a> <a className="pa-link" href="/product">All tools</a>
    <div className="pa-hero"><span>MY PLAN · {a.status}</span><h1>{plan.name}</h1>
      {a.history[0]?.status==="active" && a.status==="Active" && a.history[0].plan!=="free" && <p>Welcome to {planInfo(a.history[0].plan).name}. Your saved work stays in this account.</p>}
      {a.policy.version==="v44.0"&&<p>{plan.description}</p>}<p>{active.filter(id=>learnerFeatures[id].status==="available").length} released tools · {active.filter(id=>learnerFeatures[id].status==="preview").length} limited previews</p>
      {a.history[0]?.expires_at && <p>Recorded end date · {a.history[0].expires_at.slice(0,10)}</p>}
      <a className="pa-action" href="#included">View included features</a> <a className="pa-link" href="/pricing">Compare plans</a>
    </div>
    <h2 id="included">Included tools and limited previews</h2>
    <div className="pa-grid">{active.map(id=><a key={id} data-feature={id} href={destination(id)} className="pa-tile">
      <span>{a.benefits.includes(id)?"Account benefit":planInfo(learnerFeatures[id].minimumPlan).name} · {releaseText[learnerFeatures[id].status]}{a.history[0]?.status==="active" && !includesPlan(previous,learnerFeatures[id].minimumPlan) && includesPlan(a.history[0].plan,learnerFeatures[id].minimumPlan)?" · Newly included":""}</span>
      <strong>{learnerFeatures[id].title}</strong>{notes[id]??learnerFeatures[id].description}</a>)}</div>
    <h2>Other tools and planned features</h2>
    <p>Paid plans are open for enquiries only. No payments or automatic renewals.</p>
    {!a.degraded && !user.preview && <div className="pa-row">{getUpgradeOptions(a).map(p=><a className="pa-link" key={p.id} href={"/contact?type=pricing&plan="+p.id}>Enquire about {p.name} · R{p.monthlyRand}/month</a>)}</div>}
    {ids.filter(id=>!active.includes(id)&&!a.policy.rules[id].unassigned).map(id=><div className="pa-row" key={id} data-feature={id}><span>{learnerFeatures[id].title} · {planInfo(learnerFeatures[id].minimumPlan).name} · {releaseText[learnerFeatures[id].status]}</span><FeatureGate id={id} access={access} compact/></div>)}
    <h2>Benefits and history</h2>
    {a.grants.map((g,i)=><p key={i}>{g.source} · {g.plan??g.feature} · {g.expires_at?.slice(0,10)??"No end date"}</p>)}
    {a.history.length?a.history.map((e,i)=><p key={i}>{e.created_at.slice(0,10)} · {e.plan} · {e.status}</p>):<p>No subscription changes recorded.</p>}
    <DataControls/>
  </section>;
}
