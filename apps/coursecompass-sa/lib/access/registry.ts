import {learnerFeatures,type LearnerFeatureId as ID} from "../learner-features";
import type {LearnerPlanId as Plan} from "../pricing";
import {dependencies,ids,includesPlan,planInfo,protectedFeature,registry,ruleMap,tiers,type Registry,type Rule} from "./policy";
import {releaseText} from "./directory";

export const assigned=(r:Rule,t:Plan)=>!r.unassigned && includesPlan(t,r.minimumPlan);
export const describe=(r:Rule)=>(r.unassigned?"Off catalogue":planInfo(r.minimumPlan).name)+" · "+releaseText[r.status];
export const changes=(before:Registry,after:Registry)=>ids.filter(id=>{
  const a=before.rules[id], b=after.rules[id];
  return a.minimumPlan!==b.minimumPlan || a.status!==b.status || !!a.unassigned!==!!b.unassigned;
});
export function impact(before:Registry,after:Registry,id:ID){
  const a=before.rules[id], b=after.rules[id];
  return tiers.map(t=>planInfo(t).name+" "+(assigned(a,t)===assigned(b,t)?
    assigned(b,t)?"keeps":"excluded":assigned(b,t)?"gains":"loses")).join(" · ");
}
export const featuresFor=(policy:Registry)=>Object.fromEntries(ids.map(id=>[id,{...learnerFeatures[id],...policy.rules[id]}])) as
  Record<ID, Omit<typeof learnerFeatures[ID],"status"|"minimumPlan">&Rule>;
export function highlights(policy:Registry,t:Plan){
  const preferred:ID[]=[...planInfo(t).highlights];
  return [...new Set([...preferred,...ids.filter(id=>policy.rules[id].status==="preview"),...ids])]
    .filter(id=>!policy.rules[id].unassigned && policy.rules[id].minimumPlan===t && policy.rules[id].status!=="unavailable")
    .slice(0,preferred.length);
}

// All executable routes, dependency edges and release ceilings are code-owned.
// Parse full snapshots, never merge partial or client-provided policy into defaults.
export class InvalidPolicy extends Error {}
const invalid=(why:string):never=>{throw new InvalidPolicy(why);};
export function validateRules(input:unknown,version:string):Registry{
  if(!input || typeof input!=="object" || Array.isArray(input) || Object.keys(input).length!==ids.length)
    return invalid("The registered feature list has changed. Reload before editing.");
  const rules=ruleMap(id=>{
    const raw=(input as Record<ID,Rule>)[id], ceiling=registry.rules[id];
    // Previously saved releases remain planned until a deliberate release change.
    const held = ["mobile_application_companion","shared_study_plan","application_readiness_check","comparison_pack","shortlist_change_monitor","personalised_reminders","saved_search_updates","change_digest",
      "personal_deadline_calendar","provider_document_checklists","application_timeline","calendar_export",
      "course_comparison","intake_comparison","funding_comparison","total_cost_comparison","residence_comparison",
      "subject_scenarios","pathway_alternatives","planning_scenarios"].includes(id) && raw?.status==="planned";
    if(!raw || !tiers.includes(raw.minimumPlan) || (!held && ![ceiling.status,"unavailable"].includes(raw.status)) ||
      Object.keys(raw).some(k=>!["minimumPlan","status","dependsOn","unassigned"].includes(k)) ||
      ("unassigned" in raw && raw.unassigned!==true) ||
      JSON.stringify(raw.dependsOn)!==JSON.stringify(dependencies[id]??[]))
      return invalid(learnerFeatures[id].title+" has an invalid release, dependency or assignment.");
    if(ceiling.status==="planned" && raw.status!=="planned")
      return invalid(learnerFeatures[id].title+" must stay planned until implementation review.");
    if(protectedFeature(id) && (raw.minimumPlan!=="free" || raw.status!=="available" || raw.unassigned))
      return invalid(learnerFeatures[id].title+" is protected on Free.");
    return Object.freeze({minimumPlan:raw.minimumPlan,status:raw.status,dependsOn:Object.freeze([...(ceiling.dependsOn??[])]),
      ...(raw.unassigned?{unassigned:true as const}:{})});
  });
  function visit(id:ID,path:ID[]){
    if(path.includes(id)) invalid("Circular dependency at "+id);
    const r=rules[id];
    for(const dep of r.dependsOn??[]){
      const prerequisite=rules[dep];
      if(!prerequisite || (!r.unassigned && r.status!=="unavailable" &&
        (!assigned(prerequisite,r.minimumPlan) || prerequisite.status==="unavailable" ||
          (r.status!=="planned" && prerequisite.status==="planned"))))
        invalid(learnerFeatures[id].title+" needs "+learnerFeatures[dep].title+" on the same or a lower plan.");
      visit(dep,[...path,id]);
    }
  }
  ids.forEach(id=>visit(id,[]));
  return Object.freeze({version,rules:Object.freeze(rules)});
}
export type Action="draft"|"discard"|"publish"|"restore";
export type Revision={draftActor?:string|null;draftReason?:string|null;sequence:number;action:Action|"baseline";base:number;source:number|null;actor:string;reason:string;created_at:string;policy:Registry};
export type Workspace={rejected?:number[];head:number;active:Revision;draft:Revision|null;history:Revision[]};
export type Rights={edit:boolean;test:boolean;publish:boolean;restore:boolean};

