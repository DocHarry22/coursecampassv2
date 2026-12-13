import { getD1,parseJson } from "@/db/runtime";
import { can,getEffectiveAdminRole,type AppUser,writeAuditLog } from "@/lib/server-auth";
import { fundingSchema,saDate } from "./model";
import { ensureFundingRelease,initialFundingTemplate } from "./server";
import { runFundingMonitor } from "./monitor";
export function fundingAdminAllowed(u:AppUser|null){return Boolean(u && !u.institutionId && can(getEffectiveAdminRole(u),"content.read"));}
export async function fundingAdminOverview(){await ensureFundingRelease();const db=getD1();const[records,sources,discoveries,last]=await Promise.all([
 db.prepare("SELECT id,title,status,payload_json FROM content_records WHERE record_type IN ('bursary','scholarship') AND json_valid(payload_json) AND json_extract(payload_json,'$.fundingVersion')=1 ORDER BY status,title LIMIT 1000").all<{id:string;title:string;status:string;payload_json:string}>(),
 db.prepare("SELECT source_id,url,title,checked_at,next_check_at,status,error FROM funding_source_checks ORDER BY CASE status WHEN 'changed' THEN 0 WHEN 'unavailable' THEN 1 ELSE 2 END,title").all(),
 db.prepare("SELECT * FROM funding_discoveries WHERE status='pending' ORDER BY detected_at DESC LIMIT 200").all(),
 db.prepare("SELECT value_json,updated_at FROM platform_settings WHERE key='funding:monitor-last'").first(),
 ]);return{records:records.results.map(({payload_json,...r})=>({...r,payload:parseJson(payload_json,{})})),sources:sources.results,discoveries:discoveries.results,lastRun:last,template:initialFundingTemplate()};}
export async function fundingAdminAction(input:Record<string,unknown>,user:AppUser){
 const action=input.action;const role=getEffectiveAdminRole(user);const db=getD1(),now=new Date().toISOString();
 if(action==="monitor"){if(!can(role,"content.write")&&!can(role,"data.verify"))throw new Error("PERMISSION_DENIED");return runFundingMonitor();}
 if(action==="review_source"){
  if(!can(role,"data.verify"))throw new Error("PERMISSION_DENIED");if(typeof input.reason!=="string"||input.reason.trim().length<20)throw new Error("Explain which source fields and dates you reviewed (at least 20 characters).");
  const source=await db.prepare("SELECT source_id,checked_at,excerpt,error FROM funding_source_checks WHERE source_id=? AND status='changed'")
    .bind(String(input.sourceId??"")).first<{source_id:string;checked_at:string|null;excerpt:string;error:string}>();
  if(!source) throw new Error("Choose a changed source.");
  // A failed fetch retains the last good excerpt. Never approve that stale copy.
  if(source.error || !source.checked_at) throw new Error("Wait for a successful source check before reviewing this change.");
  if(input.checkedAt!==source.checked_at) throw new Error("The source check changed. Reload and review the latest notice.");
  const observed=parseJson<{observedFingerprint?:string}>(source.excerpt,{}).observedFingerprint;
  if(!observed) throw new Error("The observed source fingerprint is unavailable.");
  // Acknowledge source comparison only; record-level eligibility and checked dates are reviewed separately.
  const [updated]=await db.batch([
    db.prepare(`UPDATE funding_source_checks SET fingerprint=?,status='checked'
      WHERE source_id=? AND status='changed' AND error='' AND checked_at=? AND excerpt=?`)
      .bind(observed,source.source_id,source.checked_at,source.excerpt),
    db.prepare(`UPDATE approval_requests SET workflow_status='approved',reviewed_at=?,updated_at=?
      WHERE queue_type='funding_source_change' AND record_id=? AND workflow_status='submitted'
      AND json_extract(proposed_json,'$.observedFingerprint')=?
      AND EXISTS (SELECT 1 FROM funding_source_checks WHERE source_id=? AND status='checked' AND fingerprint=? AND checked_at=?)`)
      .bind(now,now,source.source_id,observed,source.source_id,observed,source.checked_at)
  ]);
  if(!updated.meta.changes) throw new Error("The source check changed. Reload and review the latest notice.");
  await writeAuditLog(user.email,"funding.source.review","funding_source",source.source_id,{reason:input.reason});return{reviewed:true};
 }
 if(action==="dismiss_discovery"){if(!can(role,"content.write")&&!can(role,"data.verify"))throw new Error("PERMISSION_DENIED");await db.prepare("UPDATE funding_discoveries SET status='dismissed',reviewed_by=?,notes=? WHERE id=? AND status='pending'").bind(user.email,String(input.reason??"").slice(0,2000),String(input.id??"")).run();return{dismissed:true};}
 if(action==="save"||action==="publish"||action==="archive"){
  if(!can(role,"content.write")&&action!=="publish")throw new Error("PERMISSION_DENIED");if(action==="publish"&&(!can(role,"content.publish")||!can(role,"data.verify")))throw new Error("PERMISSION_DENIED");
  const f=fundingSchema.parse(input.payload);const existing=await db.prepare("SELECT id,payload_json,status FROM content_records WHERE id=?").bind(f.id).first<{id:string;payload_json:string;status:string}>();
  if(action==="publish"&&(typeof input.reason!=="string"||input.reason.trim().length<20))throw new Error("Explain the current official source review before publication (at least 20 characters).");
  if(action==="publish"&&(f.publicationLevel!=="limited"||f.checkedOn!==saDate()))throw new Error("Set limited publication and today's source-checked date after reviewing the official notice. Unknown conditions must remain explicit.");
  const type=f.fundingType==="scholarship"?"scholarship":"bursary",status=action==="publish"?"verified":action==="archive"?"archived":"pending_verification";
  if(existing&&parseJson<{fundingVersion?:number}>(existing.payload_json,{}).fundingVersion!==1)throw new Error("That ID belongs to another content record.");
  const src=f.sources[0];
  await db.batch([
   db.prepare("INSERT INTO content_records(id,record_type,slug,title,payload_json,status,is_active,created_by_email,updated_by_email,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET record_type=excluded.record_type,title=excluded.title,payload_json=excluded.payload_json,status=excluded.status,is_active=excluded.is_active,updated_by_email=excluded.updated_by_email,updated_at=excluded.updated_at").bind(f.id,type,f.id,f.name,JSON.stringify(f),status,action==="archive"?"false":"true",user.email,user.email,now,now),
   db.prepare("DELETE FROM verification_records WHERE record_id=? AND record_type!=?").bind(f.id,type),
   db.prepare("INSERT INTO verification_records(id,record_type,record_id,status,source_title,source_url,source_organisation,academic_year,last_verified_at,verified_by_email,notes,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(record_type,record_id) DO UPDATE SET status=excluded.status,source_title=excluded.source_title,source_url=excluded.source_url,source_organisation=excluded.source_organisation,academic_year=excluded.academic_year,last_verified_at=excluded.last_verified_at,verified_by_email=excluded.verified_by_email,notes=excluded.notes,updated_at=excluded.updated_at").bind(`evidence:${f.id}`,type,f.id,action==="publish"?"verified":"pending_verification",src.title,src.url,f.provider,String(f.fundingYear??f.targetYear),action==="publish"?now:null,action==="publish"?user.email:null,String(input.reason??"").slice(0,2000),now,now),
   db.prepare("INSERT INTO approval_requests(id,queue_type,record_type,record_id,title,workflow_status,priority,submitted_by_email,previous_json,proposed_json,submitted_at,created_at,updated_at) VALUES(?,'funding_review',?,?,?,?,'medium',?,?,?,?,?,?)").bind(crypto.randomUUID(),type,f.id,f.name,action==="publish"?"published":action==="archive"?"archived":"submitted",user.email,existing?.payload_json??"{}",JSON.stringify(f),now,now,now),
  ]);await writeAuditLog(user.email,`funding.${action}`,"funding",f.id,{reason:input.reason??""});return{id:f.id,status};
 }
 throw new Error("Choose a supported funding action.");
}
