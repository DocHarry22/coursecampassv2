import {learnerFeatures as features} from "@/lib/learner-features";
import {ids,planInfo,tiers,type Registry} from "@/lib/access/policy";
import {assigned,changes,describe,highlights,impact} from "@/lib/access/registry";

export function Review({before,after}:{before:Registry;after:Registry}){
  const diff=changes(before,after);
  if(!diff.length)return <p>No assignment or availability changes.</p>;
  return <section className="pr-review">
    <h3>Impact on Products and Pricing</h3>
    {diff.map(id=>{
      const dependents=ids.filter(k=>after.rules[k].dependsOn?.includes(id));
      return <div className="pr-diff" key={id}>
        <strong>{features[id].title}</strong>
        <div>{describe(before.rules[id])} to <b>{describe(after.rules[id])}</b></div>
        <small>{impact(before,after,id)}</small>
        {!!dependents.length&&<div>Used by {dependents.map(k=>features[k].title).join(", ")}</div>}
      </div>;
    })}
    {tiers.map(t=>{
      const a=highlights(before,t), b=highlights(after,t);
      return a.join()!==b.join()?<p key={t}>{planInfo(t).name} highlights now include {b.map(id=>features[id].title).join(", ")||"no additions"}.</p>:null;
    })}
    <p>Account count unknown. Changes affect new eligibility. Existing benefits stay with active accounts, valid grants and uninterrupted qualifying subscriptions. Pausing a tool blocks use for everyone.</p>
    <p>Free tools and account controls are protected. Prices and payments stay unchanged.</p>
  </section>;
}
export function TierSummary({policy,drop}:{policy:Registry;drop?:(id:string,t:typeof tiers[number])=>void}){
  return <div className="pr-tiers">{tiers.map(t=>{
    const included=ids.filter(id=>assigned(policy.rules[id],t)),direct=included.filter(id=>policy.rules[id].minimumPlan===t).length;
    const count=(status:string)=>included.filter(id=>policy.rules[id].status===status).length;
    return <div key={t} className="pr-tier" data-plan={t} onDragOver={e=>{if(drop)e.preventDefault();}}
      onDrop={e=>{e.preventDefault();drop?.(e.dataTransfer.getData("text/plain"),t);}}>
      <div><strong>{planInfo(t).name}</strong> R{planInfo(t).monthlyRand}/mo</div>
      <b>{included.length}</b> total
      <small>{direct} direct · {included.length-direct} inherited</small>
      <small>{count("available")} available · {count("preview")} preview</small>
      <small>{count("planned")} planned · {count("unavailable")} paused</small>
    </div>;
  })}</div>;
}
