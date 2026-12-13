import {FeatureGate} from "@/app/components/access/FeatureGate";
import {catalogueAccess as pageAccess} from "@/lib/access/catalogue";
import {getFeatureAccess,planInfo,privateFeatures} from "@/lib/access/policy";
import {notes,releaseText} from "@/lib/access/directory";
import {learnerFeatures,type LearnerFeatureId as ID} from "@/lib/learner-features";

export async function PolicyTools({only}:{only:ID[]}){
  const access=await pageAccess();
  const items=only.filter(id=>!access.policy.rules[id].unassigned||access.benefits.includes(id));
  function card(id:ID){
    const feature=learnerFeatures[id],d=getFeatureAccess(access,id);
    return <article key={id} data-feature={id} data-min={d.minimumPlan} data-decision={d.reason} className="pa-tile">
      <span>{access.policy.rules[id].unassigned?"Account benefit":planInfo(d.minimumPlan).name} · {releaseText[d.status]}</span>
      <strong>{feature.title}</strong>
      <p>{notes[id]??feature.description}</p>
      <small>{d.status==="planned"?"No released tool":d.status==="unavailable"?"Access paused":
        d.allowed?access.benefits.includes(id)?"Included by account benefit":privateFeatures.has(id)?"Signed in · Included":"Included":
        d.reason==="AUTH_REQUIRED"?"Sign in to check access":d.reason==="SERVICE_UNAVAILABLE"?"Access check unavailable":"Outside your current plan"}</small>
      <div><FeatureGate id={id} access={access} compact/></div>
    </article>;
  }
  const previews=items.filter(id=>access.policy.rules[id].status==="preview");
  const available=items.filter(id=>access.policy.rules[id].status==="available");
  const rest=items.filter(id=>!available.includes(id)&&!previews.includes(id));
  return <section className="pa-wrap" data-policy={access.policy.version} id="preparation">
    <h2>Related tools and plan access</h2>
    <p>Check the plan and release status separately. Enquiries do not unlock tools. <a className="pa-link" href="/pricing#compare-plans">Compare plans</a></p>
    {access.degraded&&<p role="alert">We couldn’t confirm all benefits. <a href="/product">Try again</a></p>}
    {previews.length>0&&<><p>Previews use limited data or fictional forms. Submit applications yourself on the provider’s website.</p>
      <div className="pa-grid">{previews.map(card)}</div></>}
    {available.length>0&&<><div className="pa-grid">{available.map(card)}</div></>}
    {rest.length>0&&<details className="pa-line" open><summary><strong>Planned or paused tools ({rest.length})</strong></summary>
      <div className="pa-grid">{rest.map(card)}</div></details>}
    {!items.length&&<p>No tools are currently listed here. <a href="/account/plan">Check your account benefits</a></p>}
  </section>;
}
