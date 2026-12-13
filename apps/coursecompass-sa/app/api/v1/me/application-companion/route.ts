import {requireFeatureAccess} from "@/lib/access/server";
import { z } from "zod";
import { getD1,parseJson } from "@/db/runtime";
import { getApiUser } from "@/lib/server-auth";
import { apiError,apiSuccess,readJsonObject } from "@/lib/api-response";
import { getApplicationProfile } from "@/lib/applications/profile-store";
import { selectionSchema,PROFILE_CONSENT_VERSION,profileIssues } from "@/lib/applications/model";
import { resolveGuidedTarget } from "@/lib/applications/targets";
import { choiceSchema,answerSchema,fillKeys,availableValues,practiceTarget,deviceExpiry,GRANT_MS,isMobileSession,CONSENT_VERSION,type Snapshot } from "@/lib/applications/assisted/model";
import { digest,token,seal,unseal } from "@/lib/applications/assisted/crypto";
export const runtime="edge";
const command=z.discriminatedUnion("action",[
 z.object({action:z.literal("plan"),selection:selectionSchema,choices:z.array(choiceSchema).max(6),choiceConfirmed:z.boolean(),academicId:z.string().max(180).default(""),resultConfirmed:z.boolean(),answers:answerSchema}),
 z.object({action:z.literal("pair"),deviceId:z.string().uuid(),deviceKey:z.string().regex(/^[a-f0-9]{64}$/),name:z.string().trim().min(1).max(80),consent:z.literal(true),mobile:z.boolean().default(false)}),
 z.object({action:z.literal("grant"),planId:z.string().uuid(),deviceId:z.string().uuid(),keys:z.array(z.enum(fillKeys)).min(1).max(13),simulation:z.enum(["course","funding"]),sharingConsent:z.literal(true),syntheticOnly:z.literal(true)}).strict(),
 z.object({action:z.literal("revoke"),id:z.string().uuid(),kind:z.enum(["plan","device","permission"])}),
 z.object({action:z.literal("simulation"),kind:z.enum(["course","funding"])}).strict(),
]);
export async function GET(request?:Request){const u=await getApiUser();if(!u)return apiError(401,"AUTH_REQUIRED","Sign in to use your companion.");if(u.preview)return apiSuccess({simulation:true,devices:[],plans:[],pending:[]});try{const db=getD1();const practice=request&&new URL(request.url).searchParams.get("practice")==="1";const plans=await db.prepare("SELECT * FROM companion_plans WHERE owner_id=? AND revoked_at IS NULL "+(practice?"AND synthetic=1 ":"")+"ORDER BY updated_at DESC LIMIT 50").bind(u.id).all<Record<string,string>>();const devices=await db.prepare("SELECT id,name,created_at,revoked_at,key_hash FROM companion_devices WHERE owner_id=? ORDER BY created_at DESC LIMIT 50").bind(u.id).all<Record<string,string>>();
const now=new Date().toISOString();
const pending=await db.prepare(`SELECT g.id,g.device_id,g.expires_at,p.channel FROM companion_grants g
 JOIN companion_devices d ON d.id=g.device_id AND d.owner_id=g.owner_id
 JOIN companion_plans p ON p.id=g.plan_id AND p.owner_id=g.owner_id
 WHERE g.owner_id=? AND g.consumed_at IS NULL AND g.expires_at>? AND g.consent_version=?
 AND d.revoked_at IS NULL AND p.revoked_at IS NULL ORDER BY g.created_at DESC LIMIT 50`).bind(u.id,now,CONSENT_VERSION).all();
return apiSuccess({plans:await Promise.all(plans.results.map(async({encrypted_snapshot,...p})=>({...p,snapshot:Number(p.synthetic)===1?await unseal(encrypted_snapshot,u.id):null}))),pending:pending.results,devices:devices.results.map(({key_hash,...d})=>({...d,mobile:isMobileSession(key_hash),expired:deviceExpiry(d.created_at)<=now,expiresAt:deviceExpiry(d.created_at)})),support:{realPortals:"guided_only_pending_validation",desktop:"extension_test_package",android:"native_prototype",ios:"safari_conversion_source"}});}catch{return apiError(503,"COMPANION_UNAVAILABLE","Your application companion could not be loaded.");}}
export async function POST(request:Request){const u=await getApiUser();if(!u)return apiError(401,"AUTH_REQUIRED","Sign in to use your companion.");if(u.preview)return apiError(403,"PREVIEW_READ_ONLY","Administrator inspection is read-only.");if(request.headers.get("origin")!==new URL(request.url).origin)return apiError(403,"ORIGIN_MISMATCH","Approve this operation inside CourseCompass.");const b=await readJsonObject(request);if(!b.ok)return b.response;const p=command.safeParse(b.value);if(!p.success)return apiError(422,"INVALID_COMPANION_REQUEST","Check the application and permission fields.");
 try{const db=getD1(),c=p.data,now=new Date().toISOString();
 if(c.action==="pair"||c.action==="grant"||c.action==="plan"){
   const denied=await requireFeatureAccess(u,c.action==="plan"?"reusable_preparation_packs":c.action==="pair"&&c.mobile?"mobile_application_companion":"paired_application_companion");
   if(denied)return denied;
 }
 if(c.action==="pair"){
   const digestKey=(c.mobile?"mobile:":"")+await digest(c.deviceKey);
   const saved=await db.prepare("INSERT OR IGNORE INTO companion_devices(id,owner_id,key_hash,name,created_at) VALUES(?,?,?,?,?)")
     .bind(c.deviceId,u.id,digestKey,c.mobile?"Mobile practice tab":c.name,now).run();
   if(!saved.meta.changes)return apiError(409,"PAIR_USED","Start a new session with a fresh device identity.");
   return apiSuccess({paired:true,id:c.deviceId,expiresAt:deviceExpiry(now),transferred:false,submittedToProvider:false});
 }
 if(c.action==="revoke"){
   const sql=c.kind==="permission"?"UPDATE companion_grants SET expires_at=? WHERE id=? AND owner_id=? AND consumed_at IS NULL AND expires_at>?":
     c.kind==="plan"?"UPDATE companion_plans SET revoked_at=? WHERE id=? AND owner_id=?":"UPDATE companion_devices SET revoked_at=? WHERE id=? AND owner_id=?";
   const change=await db.prepare(sql).bind(now,c.id,u.id,...(c.kind==="permission"?[now]:[])).run();
   if(!change.meta.changes)return apiError(404,"NO_ACTIVE_RECORD","No matching permission remains. Check your sessions.");
   return apiSuccess({revoked:true});
 }
 if(c.action==="plan"||c.action==="simulation"){
 let snapshot:Snapshot,title:string,channel:string,cycle:string,selection:unknown,synthetic=0;
 if(c.action==="simulation"){synthetic=1;title=`Fictional ${c.kind} application`;channel=`simulation-${c.kind}`;cycle="simulation";selection={type:c.kind==="course"?"institution":"funding",id:channel};snapshot={profile:{givenNames:"Demo",surname:"Learner",contactEmail:"demo@example.test",mobile:"+27820000000",addressLine:"1 Fictional Road",city:"Kalahari Demo Town",postalCode:"0001",schoolName:"Fictional Secondary",schoolYear:"2026"},profileVersion:"synthetic-v1",academic:{label:"Fictional final results",subjects:[{subject:"Mathematics",mark:75}]},choices:[{code:"DEMO-ENG",title:"Demonstration Engineering",campus:"Demo campus",intake:"Simulation intake"}],answers:{householdDefinition:"Fictional learner and guardian",incomePeriod:"annual",incomeBasis:"gross",incomeAmount:"120000",incomeConfirmed:true,residencePreference:"undecided"},choiceConfirmed:true,resultConfirmed:true};}
 else{const profile=await getApplicationProfile(u.id);if(!profile?.completedAt||profile.consentVersion!==PROFILE_CONSENT_VERSION||profileIssues(profile.profile).length)return apiError(409,"PROFILE_REQUIRED","Complete your private profile first.");const t=await resolveGuidedTarget(c.selection);if(!t?.url)return apiError(404,"TARGET_NOT_FOUND","A published official route is required.");if(c.choices.some(x=>t.cycle!=="current"&&x.intake!==t.cycle))return apiError(422,"INTAKE_MISMATCH","Keep choices in this application cycle.");let academic:unknown=null;if(c.academicId){const a=await db.prepare("SELECT label,exam_stage,subjects_json,updated_at FROM academic_profiles WHERE id=? AND user_email=? AND archived_at IS NULL").bind(c.academicId,u.email).first<Record<string,string>>();if(!a)return apiError(404,"RESULTS_NOT_FOUND","Choose your own saved result set.");if(!c.resultConfirmed)return apiError(422,"CONFIRM_RESULTS","Confirm which result set to use.");academic={id:c.academicId,label:a.label,examStage:a.exam_stage,subjects:parseJson(a.subjects_json,[]),version:a.updated_at};}snapshot={profile:profile.profile,profileVersion:profile.updatedAt,academic,choices:c.choices,answers:c.answers,choiceConfirmed:c.choiceConfirmed,resultConfirmed:c.resultConfirmed};title=t.title;channel=new URL(t.url).origin+new URL(t.url).pathname;cycle=t.cycle;selection=t.selection;}
 const id=crypto.randomUUID();await db.prepare("INSERT INTO companion_plans(id,owner_id,title,channel,cycle,selection_json,encrypted_snapshot,synthetic,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id,u.id,title,channel,cycle,JSON.stringify(selection),await seal(snapshot,u.id),synthetic,now,now).run();const saved=await db.prepare("SELECT id FROM companion_plans WHERE id=? AND owner_id=?").bind(id,u.id).first();if(!saved)throw Error("Readback failed");return apiSuccess({id,saved:true,synthetic:Boolean(synthetic),...(synthetic?{snapshot}:{}),realPortalSupport:"guided_only_pending_validation"});}
 if(c.action==="grant"){
 const plan=await db.prepare("SELECT * FROM companion_plans WHERE id=? AND owner_id=? AND revoked_at IS NULL").bind(c.planId,u.id).first<Record<string,string|number>>();const device=await db.prepare("SELECT id,key_hash,created_at FROM companion_devices WHERE id=? AND owner_id=? AND revoked_at IS NULL").bind(c.deviceId,u.id).first<Record<string,string>>();if(!plan||!device)return apiError(404,"PLAN_OR_DEVICE_NOT_FOUND","Choose an active plan and helper belonging to you.");
 if(!plan.synthetic||plan.channel!==`simulation-${c.simulation}`)return apiError(409,"PORTAL_NOT_VALIDATED","This portal supports guided applications only. The simulated helper cannot receive real learner profiles.");
 const mobile=isMobileSession(device.key_hash),until=deviceExpiry(device.created_at);
 if(until<=now)return apiError(409,"PAIR_EXPIRED","This session ended. Pair again before choosing fields.");
 if(mobile){const denied=await requireFeatureAccess(u,"mobile_application_companion");if(denied)return denied;}
 const adapter=practiceTarget(new URL(request.url).origin,c.simulation,mobile),values=availableValues(await unseal<Snapshot>(String(plan.encrypted_snapshot),u.id));const keys=[...new Set(c.keys)];if(keys.length!==c.keys.length||keys.some(k=>!adapter.fields.some(f=>f.key===k)||!values[k]))return apiError(422,"FIELD_NOT_APPROVED","Select only supported fields with confirmed answers.");
 const secret=token(),id=crypto.randomUUID(),expires=new Date(Math.min(Date.now()+GRANT_MS,Date.parse(until))).toISOString();
 await db.batch([
 db.prepare("UPDATE companion_grants SET expires_at=? WHERE device_id=? AND owner_id=? AND consumed_at IS NULL AND expires_at>?").bind(now,c.deviceId,u.id,now),
 db.prepare("INSERT INTO companion_grants(id,owner_id,plan_id,device_id,token_hash,adapter_json,keys_json,consent_version,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)").bind(id,u.id,c.planId,c.deviceId,await digest(secret),JSON.stringify(adapter),JSON.stringify(keys),CONSENT_VERSION,expires,now)]);return apiSuccess({id,transferred:false,submittedToProvider:false,grant:secret,adapter,expiresAt:expires,keys,notice:"Filling can share information before Submit. This grant contains fictional information only."});}
 }catch{return apiError(503,"COMPANION_SAVE_FAILED","The operation could not be saved. No permission was issued.");}}
