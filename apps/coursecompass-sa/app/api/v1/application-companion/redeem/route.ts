import {z} from "zod";
import {requireFeatureAccess} from "@/lib/access/server";
import {getApiAccountForRead} from "@/lib/server-auth";
import {getD1} from "@/db/runtime";
import {apiError,apiSuccess,readJsonObject} from "@/lib/api-response";
import {digest,unseal} from "@/lib/applications/assisted/crypto";
import {availableValues,CONSENT_VERSION,deviceExpiry,fillKeys,isMobileSession,practiceTarget,safeContext,type Snapshot} from "@/lib/applications/assisted/model";
export const runtime="edge";
// Browser helpers use only a bearer credential. Mobile transfers also require the original account.
const cors=(r:Response)=>{r.headers.set("Access-Control-Allow-Origin","*");return r;};
export async function OPTIONS(){return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Max-Age":"300"}});}
const secret=z.string().regex(/^[a-f0-9]{64}$/);
const approved=z.array(z.enum(fillKeys)).min(1).max(13);
const receipt=z.object({grant:secret,deviceId:z.string().uuid(),url:z.string().max(512),fingerprint:z.string().max(80),keys:approved,consent:z.literal(true)}).strict();
const denied=()=>cors(apiError(403,"GRANT_INVALID","This permission expired, changed or was cancelled. Review the selection again."));
type Row={id:string;owner_id:string;channel:string;adapter_json:string;consent_version:string;keys_json:string;key_hash:string;paired_at:string;encrypted_snapshot:string;expires_at:string};

export async function POST(request:Request){
 const b=await readJsonObject(request);
 if(!b.ok)return cors(b.response);
 const key=request.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 if(!key)return cors(apiError(401,"HELPER_AUTH_REQUIRED","A paired helper is required."));
 const input=receipt.safeParse(b.value);
 if(!input.success)return denied();
 const {grant,deviceId,url,keys,fingerprint}=input.data;
 try{
   const db=getD1(),origin=new URL(request.url).origin;
   const r=await db.prepare(`SELECT g.*,p.encrypted_snapshot,p.channel,d.key_hash,d.created_at AS paired_at
     FROM companion_grants g JOIN user_accounts u ON u.id=g.owner_id AND u.status='active'
     JOIN companion_plans p ON p.id=g.plan_id AND p.owner_id=g.owner_id AND p.synthetic=1 AND p.revoked_at IS NULL
     JOIN companion_devices d ON d.id=g.device_id AND d.owner_id=g.owner_id AND d.revoked_at IS NULL
     WHERE g.token_hash=? AND g.device_id=? AND g.consumed_at IS NULL AND g.expires_at>?`)
     .bind(await digest(grant),deviceId,new Date().toISOString()).first<Row>();
   if(!r||r.consent_version!==CONSENT_VERSION||deviceExpiry(r.paired_at)<=new Date().toISOString())return denied();
   const mobile=isMobileSession(r.key_hash);
   if(r.key_hash!==(mobile?"mobile:":"")+await digest(key))return denied();
   if(mobile){
     const actor=await getApiAccountForRead(false);
     if(actor?.preview||actor?.id!==r.owner_id||request.headers.get("origin")!==origin)return denied();
   }
   const kind=r.channel==="simulation-course"?"course":r.channel==="simulation-funding"?"funding":null;
   if(!kind)return denied();
   const adapter=practiceTarget(origin,kind,mobile);
   if(r.adapter_json!==JSON.stringify(adapter)||fingerprint!==adapter.fingerprint||url!==adapter.url||!safeContext(url,adapter.url))return denied();
   const permitted=approved.parse(JSON.parse(r.keys_json));
   if(new Set(keys).size!==keys.length||keys.some(k=>!permitted.includes(k)||!adapter.fields.some(f=>f.key===k)))return denied();
   const all=availableValues(await unseal<Snapshot>(r.encrypted_snapshot,r.owner_id));
   if(keys.some(k=>!all[k]))return denied();
   const gate=await requireFeatureAccess({id:r.owner_id},mobile?"mobile_application_companion":"paired_application_companion");
   if(gate)return cors(gate);
   const now=new Date().toISOString();
   if(now>=deviceExpiry(r.paired_at))return denied();
   const changed=await db.prepare(`UPDATE companion_grants SET consumed_at=?
     WHERE id=? AND owner_id=? AND consumed_at IS NULL AND expires_at>? AND consent_version=? AND adapter_json=? AND keys_json=?
     AND EXISTS(SELECT 1 FROM user_accounts WHERE id=companion_grants.owner_id AND status='active')
     AND EXISTS(SELECT 1 FROM companion_devices d WHERE d.id=companion_grants.device_id AND d.owner_id=companion_grants.owner_id AND d.revoked_at IS NULL AND d.key_hash=?)
     AND EXISTS(SELECT 1 FROM companion_plans p WHERE p.id=companion_grants.plan_id AND p.owner_id=companion_grants.owner_id AND p.synthetic=1 AND p.channel=? AND p.revoked_at IS NULL)`)
     .bind(now,r.id,r.owner_id,now,CONSENT_VERSION,r.adapter_json,r.keys_json,r.key_hash,r.channel).run();
   if(!changed.meta.changes)return denied();
   return cors(apiSuccess({adapter,values:Object.fromEntries(keys.map(k=>[k,all[k]])),synthetic:true,submittedToProvider:false}));
 }catch{return cors(apiError(503,"HELPER_UNAVAILABLE","The selection could not be checked. Continue manually."));}
}
