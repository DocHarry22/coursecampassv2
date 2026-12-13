import {getD1} from "@/db/runtime";
import {getUserEntitlements} from "@/lib/access/server";
import {getFeatureAccess} from "@/lib/access/policy";
import {getApplicationProfile} from "@/lib/applications/profile-store";
import {PROFILE_CONSENT_VERSION,ageOn,officialHttps,profileIssues} from "@/lib/applications/model";
import {digest,token} from "@/lib/applications/assisted/crypto";
import {getPublishedOfferings} from "@/lib/catalogue/server";
import {getStoredPlan,listStoredPlans} from "@/lib/planning/store";
import type {PlanKind} from "@/lib/planning/model";
import {consentVersion,snapshotSchema,type Options,type Owned,type Snapshot,type Shared} from "./model";

export const accountTag=(id:string)=>digest("sharing-session:"+id);
const kindLabels={preferred:"Preferred route",backup:"Backup route","lower-cost":"Cost comparison"} as const;
const dateInSA=(now:Date)=>new Date(now.getTime()+7200000).toISOString().slice(0,10);

// Fail closed if the learner's profile, consent or original access can no longer be confirmed.
// No part of the application profile is returned to either sharing screen.
export async function permission(owner:string,now:Date){
  const access=await getUserEntitlements({id:owner});
  if(!getFeatureAccess(access,"shared_study_plan").allowed)return null;
  const p=await getApplicationProfile(owner).catch(()=>null),today=dateInSA(now);
  if(!p?.completedAt||p.consentVersion!==PROFILE_CONSENT_VERSION||!p.profile.consentToStore||
    p.profile.ageGroup!=="adult"||(ageOn(p.profile.dateOfBirth,today)??0)<18||profileIssues(p.profile,today).length)return null;
  const event=await getD1().prepare("SELECT sequence FROM subscription_events WHERE owner_id=? ORDER BY sequence DESC LIMIT 1")
    .bind(owner).first<{sequence:number}>();
  const grants=access.grants.filter(g=>g.plan||g.feature==="shared_study_plan").map(g=>[g.id,g.plan,g.feature,g.expires_at]).sort();
  return digest(JSON.stringify([consentVersion,owner,p.updatedAt,p.consentVersion,access.plan,event?.sequence,grants,access.policy.rules.shared_study_plan]));
}
export async function planList(owner:string){
  const plans=await listStoredPlans(owner);
  const published=new Map((plans.length?await getPublishedOfferings():[]).map(c=>[c.id,c]));
  return plans.map(({id,revision,name,choices})=>({id,revision,name,choices:choices.map(choice=>{
    const c=published.get(choice.id);
    return {id:choice.id,available:!!c,name:c?[c.name,c.institutionName,c.campus,c.intakeYear].join(" · "):choice.name};
  })}));
}

// Rebuild exactly the selected fields from the current published catalogue, never client text.
export async function prepare(owner:string,input:Options,now:Date){
  const plan=await getStoredPlan(owner,input.planId);
  if(!plan||plan.revision!==input.revision||new Set(input.choices).size!==input.choices.length||
    new Set(input.fields).size!==input.fields.length)return null;
  const choices=plan.choices.filter(c=>input.choices.includes(c.id));
  if(choices.length!==input.choices.length)return null;
  const rows=await getPublishedOfferings(),snapshot:Snapshot={courses:[]};
  if(input.fields.includes("purpose"))snapshot.purpose=kindLabels[plan.kind as PlanKind];
  for(const {id} of choices){
    const row=rows.find(r=>r.id===id);
    if(!row)return null;
    const course:Snapshot["courses"][number]={course:row.name,institution:row.institutionName};
    if(input.fields.includes("campus"))course.campus=row.campus;
    if(input.fields.includes("intake"))course.intake=row.intakeYear;
    if(input.fields.includes("sources")){
      const urls=[...row.sources.filter(s=>s.kind==="requirements"&&s.accessMethod!=="unavailable").map(s=>s.url),row.application.informationUrl];
      const url=urls.map(officialHttps).find(s=>s&&!new URL(s).search&&!new URL(s).hash);
      if(url)course.source=url;
    }
    snapshot.courses.push(course);
  }
  const stamp=await permission(owner,now);
  const proof=stamp?await digest(JSON.stringify([stamp,plan.id,plan.revision,input.hours,input.choices,input.fields,snapshot])):null;
  return {snapshot:snapshotSchema.parse(snapshot),proof,stamp};
}

export async function newCode(recipient:string,now:Date){
  const code=token().slice(0,32),expiresAt=new Date(now.getTime()+15*60000).toISOString();
  await getD1().prepare("INSERT INTO study_review_codes (recipient_id,code_hash,expires_at) VALUES (?,?,?) ON CONFLICT(recipient_id) DO UPDATE SET code_hash=excluded.code_hash,expires_at=excluded.expires_at")
    .bind(recipient,await digest(code),expiresAt).run();
  return {code,expiresAt};
}
export async function approve(owner:string,input:Options&{code:string;proof:string},now:Date){
  const preview=await prepare(owner,input,now);
  if(!preview?.stamp||!preview.proof||preview.proof!==input.proof)return "stale";
  const db=getD1(),time=now.toISOString(),expiresAt=new Date(now.getTime()+input.hours*3600000).toISOString();
  const id=crypto.randomUUID(),hash=await digest(input.code);
  // One-use recipient binding, current revision and limits are checked in the write itself.
  const [created]=await db.batch([
    db.prepare(`INSERT OR IGNORE INTO study_shares
      (id,owner_id,plan_id,recipient_id,code_hash,code_end,snapshot,permission,consent_version,created_at,expires_at)
      SELECT ?,p.owner_id,p.id,c.recipient_id,c.code_hash,?,?,?,?,?,? FROM planning_scenarios p
      JOIN study_review_codes c ON c.code_hash=? AND c.expires_at>?
      JOIN user_accounts u ON u.id=c.recipient_id AND u.status='active'
      JOIN user_accounts o ON o.id=p.owner_id AND o.status='active'
      WHERE p.id=? AND p.owner_id=? AND p.revision=? AND p.owner_id<>c.recipient_id
      AND (SELECT count(*) FROM study_shares WHERE owner_id=p.owner_id AND revoked_at IS NULL AND expires_at>?)<10
      AND (SELECT count(*) FROM study_shares WHERE recipient_id=c.recipient_id AND revoked_at IS NULL AND expires_at>?)<10`)
      .bind(id,input.code.slice(-4),JSON.stringify(preview.snapshot),preview.stamp,consentVersion,time,expiresAt,hash,time,input.planId,owner,input.revision,time,time),
    db.prepare("DELETE FROM study_review_codes WHERE code_hash=? AND EXISTS (SELECT 1 FROM study_shares WHERE id=?)").bind(hash,id)
  ]);
  return created.meta.changes===1?"created":"unavailable";
}
type ShareRow={id:string;owner_id:string;code_end:string;snapshot:string;permission:string;consent_version:string;created_at:string;expires_at:string;revoked_at:string|null};
const copy=(r:ShareRow):Shared=>({snapshot:snapshotSchema.parse(JSON.parse(r.snapshot)),createdAt:r.created_at,expiresAt:r.expires_at,codeEnd:r.code_end});
export async function exportShares(owner:string){
  const records=await getD1().prepare("SELECT * FROM study_shares WHERE owner_id=? ORDER BY created_at DESC").bind(owner).all<ShareRow>();
  return records.results.map(r=>({...copy(r),revokedAt:r.revoked_at,consentVersion:r.consent_version}));
}
export async function management(owner:string,now:Date){
  const records=await getD1().prepare(`SELECT s.*,u.status AS reader FROM study_shares s JOIN user_accounts u ON u.id=s.recipient_id
    WHERE s.owner_id=? ORDER BY (s.revoked_at IS NULL AND s.expires_at>?) DESC,s.created_at DESC LIMIT 50`).bind(owner,now.toISOString()).all<ShareRow&{reader:string}>();
  const stamp=records.results.length?await permission(owner,now):null;
  return records.results.map((r):Owned=>({...copy(r),id:r.id,state:r.revoked_at?"Revoked":r.expires_at<=now.toISOString()?"Expired":
    r.reader!=="active"||stamp!==r.permission||r.consent_version!==consentVersion?"Access ended":"Active"}));
}

export async function received(recipient:string,now:Date){
  const db=getD1(),time=now.toISOString();
  const code=await db.prepare("SELECT expires_at FROM study_review_codes WHERE recipient_id=? AND expires_at>?").bind(recipient,time).first<{expires_at:string}>();
  const records=await db.prepare(`SELECT s.* FROM study_shares s
    JOIN user_accounts o ON o.id=s.owner_id AND o.status='active'
    JOIN user_accounts r ON r.id=s.recipient_id AND r.status='active'
    JOIN planning_scenarios p ON p.id=s.plan_id AND p.owner_id=s.owner_id
    WHERE s.recipient_id=? AND s.revoked_at IS NULL AND s.expires_at>? AND s.consent_version=?
    ORDER BY s.created_at DESC LIMIT 10`).bind(recipient,time,consentVersion).all<ShareRow>();
  const stamps=new Map<string,string|null>(),items:Shared[]=[];
  for(const r of records.results){
    if(!stamps.has(r.owner_id))stamps.set(r.owner_id,await permission(r.owner_id,now));
    if(stamps.get(r.owner_id)!==r.permission)continue;
    // Check for a concurrent revocation or account closure after the permission read.
    const active=await db.prepare("SELECT id FROM study_shares WHERE id=? AND recipient_id=? AND revoked_at IS NULL AND expires_at>?")
      .bind(r.id,recipient,new Date().toISOString()).first();
    if(active)items.push(copy(r));
  }
  return {received:items,codeExpiry:code?.expires_at??null};
}
