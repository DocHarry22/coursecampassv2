import {getD1,parseJson} from "@/db/runtime";
import {profileIssues,PROFILE_CONSENT_VERSION,selectionSchema,applicationPath,type GuidedTarget} from "../model";
import {resolveGuidedTarget} from "../targets";
import {getApplicationProfile} from "../profile-store";
import {unseal} from "./crypto";
import {availableValues,type Snapshot} from "./model";

type Owner={id:string;email:string};
type Profile=Awaited<ReturnType<typeof getApplicationProfile>>;
const permitted=(p:Profile)=>!!p && p.consentVersion===PROFILE_CONSENT_VERSION && p.profile.consentToStore;
type Plan={id:string;title:string;cycle:string;selection_json:string;channel:string;encrypted_snapshot:string;synthetic:number};
const query="SELECT id,title,cycle,selection_json,channel,encrypted_snapshot,synthetic FROM companion_plans WHERE owner_id=? AND revoked_at IS NULL";
function groups(){return {missing:[] as string[],confirm:[] as string[],complete:[] as string[]};}
export function profileReview(p:Profile){
  const g=groups();
  if(!p)g.missing.push("Create a private profile and confirm permission to store it.");
  else if(!permitted(p))g.missing.push("Review and renew your profile permission before using a pack.");
  else {
    const issues=profileIssues(p.profile);
    g.missing.push(...issues);
    if(!p.completedAt&&!issues.length)g.missing.push("Finish saving your profile.");
    if(p.completedAt&&!issues.length)g.complete.push("Required CourseCompass profile fields and storage permission.");
    if(!p.profile.identityNumber)g.confirm.push("Provide identity details directly to the provider if required.");
  }
  return g;
}
export function checklistReview(target:GuidedTarget|null,cycle:string,checked:string[]){
  const g=groups();
  if(!target?.url||target.cycle!==cycle){g.confirm.push("Route or intake changed. Reopen the guide and check its current requirements.");return g;}
  for(const doc of target.documents){
    if(checked.includes(doc))g.complete.push("Marked by you · "+doc);
    else if(target.checklistComplete)g.missing.push("Check off or confirm · "+doc);
    else g.confirm.push(doc);
  }
  if(!target.checklistComplete||!target.documents.length)g.confirm.push("The full document list is unknown. Confirm it with the provider.");
  g.confirm.push("Confirm the deadline and application channel with "+target.provider+".");
  return g;
}
async function inspect(owner:Owner,row:Plan,p:Profile){
  const selection=selectionSchema.parse(JSON.parse(row.selection_json));
  const path=applicationPath(selection).replace("/apply?","/applications/assistant?");
  const block=(reason:string)=>({reason,path,values:null});
  if(!permitted(p)||!p?.completedAt||profileIssues(p.profile).length)return block("Complete the current profile and check permission before preparing a new pack.");
  const s=await unseal<Snapshot>(row.encrypted_snapshot,owner.id);
  if(s.profileVersion!==p.updatedAt||!s.profile.consentToStore)return block("Profile changed. Check the current details and save a new pack.");
  const target=await resolveGuidedTarget(selection);
  if(!target?.url||target.cycle!==row.cycle||target.title!==row.title||new URL(target.url).origin+new URL(target.url).pathname!==row.channel)
    return block("Guide or intake changed. Review the current route and save a new pack.");
  if(s.academic){
    const a=s.academic as {id?:string;version?:string};
    const live=a.id?await getD1().prepare("SELECT updated_at FROM academic_profiles WHERE id=? AND user_email=? AND archived_at IS NULL").bind(a.id,owner.email).first<{updated_at:string}>():null;
    if(!live||!s.resultConfirmed||live.updated_at!==a.version)return block("Results changed or need confirmation. Choose a current result set and save a new pack.");
  }
  const g=groups();
  g.complete.push("Current profile, saved permission and guide checked.");
  if(selection.type!=="funding"&&!s.choices.length)g.missing.push("Add the programme, code, campus and intake to prepare a study choice.");
  else if(s.choices.length&&!s.choiceConfirmed)g.confirm.push("Confirm your programme choices and order.");
  else if(s.choices.length)g.complete.push("Programme choices confirmed by you.");
  if(s.choices.length>1)g.confirm.push("Multiple choices must be entered manually in the provider form.");
  if(!s.academic)g.confirm.push("Check which results the provider requires.");
  if(selection.type==="funding"&&!availableValues(s).householdIncome)g.confirm.push("Confirm whether income evidence is required.");
  return {reason:null,path,values:availableValues({...s,profile:p.profile}),groups:g,choices:s.choices};
}
export async function checkPack(owner:Owner,id:string){
  const row=await getD1().prepare(query+" AND id=?").bind(owner.id,id).first<Plan>();
  if(!row)return null;
  if(row.synthetic)return {reason:null,values:availableValues(await unseal<Snapshot>(row.encrypted_snapshot,owner.id)),path:"",choices:[],synthetic:true};
  return inspect(owner,row,await getApplicationProfile(owner.id));
}
export async function readiness(u:Owner){
  const p=await getApplicationProfile(u.id),db=getD1();
  const result=[{title:"Private profile",path:"/application-profile",...profileReview(p)}];
  const plans=await db.prepare(query+" AND synthetic=0 ORDER BY updated_at DESC LIMIT 11").bind(u.id).all<Plan>();
  for(const row of plans.results.slice(0,10)){
    const item=await inspect(u,row,p), g="groups" in item?item.groups:groups();
    if(item.reason)g.missing.push(item.reason);
    result.push({title:"Pack · "+row.title+" · "+row.cycle,path:item.path,...g});
  }
  const guides=await db.prepare("SELECT target_type AS type,target_id AS id,window_id AS windowId,title,cycle,checklist_json FROM guided_application_records WHERE owner_id=? ORDER BY updated_at DESC LIMIT 11").bind(u.id).all<Record<string,string>>();
  for(const row of guides.results.slice(0,10)){
    const s=selectionSchema.parse(row), target=await resolveGuidedTarget(s);
    result.push({title:"Checklist · "+row.title+" · "+row.cycle,path:applicationPath(s),...checklistReview(target,row.cycle,parseJson(row.checklist_json,[]))});
  }
  return {result,limited:guides.results.length>10||plans.results.length>10};
}
export type Readiness=Awaited<ReturnType<typeof readiness>>;
