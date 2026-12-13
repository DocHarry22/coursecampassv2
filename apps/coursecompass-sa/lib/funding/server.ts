import { getD1, parseJson } from "@/db/runtime";
import release from "./release.json";
import sourceRegister from "./sources.json";
import { fundingSchema, fundingView, type Funding } from "./model";

export const FUNDING_RELEASE = "funding-2026-12-04-v1";
const actor = "release:coursecompass-funding";
export async function ensureFundingRelease(database = getD1()) {
  if (await database.prepare("SELECT key FROM platform_settings WHERE key = ?").bind(`funding:${FUNDING_RELEASE}`).first()) return;
  const now = new Date().toISOString();
  // Reviewed data bootstrap only. Table creation is owned by Drizzle migrations.
  const statements: D1PreparedStatement[] = [];
  for (const raw of release) {
    const f = fundingSchema.parse(raw); const verified = f.publicationLevel === "limited"; const type = f.fundingType === "scholarship" ? "scholarship" : "bursary";
    const source = f.sources[0];
    statements.push(
      database.prepare("INSERT OR IGNORE INTO content_records (id,record_type,slug,title,payload_json,status,is_active,created_by_email,updated_by_email,created_at,updated_at) VALUES (?,?,?,?,?,?, 'true',?,?,?,?)").bind(f.id,type,f.id,f.name,JSON.stringify(f),verified ? "verified" : "pending_verification",actor,actor,now,now),
      database.prepare("INSERT OR IGNORE INTO verification_records (id,record_type,record_id,status,source_title,source_url,source_organisation,academic_year,last_verified_at,verified_by_email,notes,created_at,updated_at) SELECT ?,record_type,id,?,?,?,?,?,?,?,?,?,? FROM content_records WHERE id=? AND created_by_email=? AND json_extract(payload_json,'$.seedRelease')=?").bind(`evidence:${f.id}`,verified ? "verified" : "pending_verification",source.title,source.url,f.provider,String(f.fundingYear ?? f.targetYear),verified ? f.checkedOn : null,verified ? actor : null,"Limited source review; exact course approval and unconfirmed conditions remain explicit. Not an award decision.",now,now,f.id,actor,FUNDING_RELEASE),
    );
    if (!verified) statements.push(database.prepare("INSERT OR IGNORE INTO approval_requests (id,queue_type,record_type,record_id,title,workflow_status,priority,submitted_by_email,notes_json,proposed_json,submitted_at,created_at,updated_at) SELECT ?, 'funding_review',record_type,id,title,'submitted','medium',?,?,?,?,?,? FROM content_records WHERE id=? AND created_by_email=?").bind(`funding-review:${f.id}`,actor,JSON.stringify(f.unresolved),JSON.stringify(f),now,now,now,f.id,actor));

  }
  for(let offset=0;offset<statements.length;offset+=40){const result=await database.batch(statements.slice(offset,offset+40));if(result.some(x=>!x.success))throw new Error("Funding release could not be loaded.");}
  for (let offset=0;offset<sourceRegister.length;offset+=30) {
    await database.batch(sourceRegister.slice(offset,offset+30).map(s => database.prepare("INSERT OR IGNORE INTO funding_source_checks (source_id,url,title,next_check_at,status) VALUES (?,?,?,?,?)").bind(s.id,s.url,s.title,now,/labs-|code-/.test(s.id) ? "excluded" : "pending")));
  }
  await database.batch([
    database.prepare("INSERT OR IGNORE INTO audit_logs (id,actor_email,action,entity_type,entity_id,module,detail_json,created_at) VALUES (?,?,'funding.bootstrap','funding_release',?,'funding',?,?)").bind(`funding:${FUNDING_RELEASE}`,actor,FUNDING_RELEASE,JSON.stringify({published:20,staged:30,overwrite:false}),now),
    database.prepare("INSERT OR IGNORE INTO platform_settings (key,value_json,updated_by_email,updated_at) VALUES (?,?,?,?)").bind(`funding:${FUNDING_RELEASE}`,JSON.stringify({reviewedOn:"2026-12-04",published:20,staged:30}),actor,now),
  ]);
}
export async function getFundingRecords(database = getD1(), now = new Date(), bootstrap=true) {
  if(bootstrap)await ensureFundingRelease(database);
  const checks = await database.prepare("SELECT source_id AS id FROM funding_source_checks WHERE status='changed'").all<{id:string}>();
  const changed = new Set(checks.results.map(x=>x.id)); const items = [];
  for (let offset=0;offset<=10000;offset+=200) {
    const page = await database.prepare("SELECT c.id,c.payload_json AS payloadJson FROM content_records c JOIN verification_records v ON v.record_type=c.record_type AND v.record_id=c.id WHERE c.record_type IN ('bursary','scholarship') AND c.status='verified' AND c.is_active='true' AND v.status='verified' AND json_valid(c.payload_json) AND json_extract(c.payload_json,'$.fundingVersion')=1 ORDER BY c.id LIMIT 200 OFFSET ?").bind(offset).all<{id:string;payloadJson:string}>();
    for (const row of page.results) { const f = fundingSchema.safeParse(parseJson(row.payloadJson,{})); if (!f.success || f.data.id!==row.id) throw new Error("A published funding record needs review."); items.push(fundingView(f.data,now,f.data.sources.some(s=>changed.has(s.id)))); }
    if(page.results.length<200) return items.sort((a,b)=>a.name.localeCompare(b.name));
  }
  throw new Error("Funding pagination limit exceeded.");
}
export async function getFunding(id: string, database = getD1()) { return (await getFundingRecords(database)).find(f=>f.id===id) ?? null; }
export function initialFundingTemplate(): Funding { return { ...fundingSchema.parse(release[0]), id:"cc-funding-new-provider-award",name:"New award — replace before publishing",provider:"Provider name",institutionIds:[],institutionApprovalRequired:true,approvedProgrammeIds:null,fieldIds:[],coverage:{},documents:[],documentsComplete:false,eligibilityNotes:[],fundingYear:null,policyYears:[],fundingType:"bursary",publicationLevel:"review_required",summary:"Confirm the annual call and eligibility.",limits:[],rules:{},unresolved:["Verify current dates, qualification scope, costs covered and the official application route."],sources:[],officialSourceUrl:"https://example.invalid/",applicationUrl:"https://example.invalid/",windows:[{id:"new-provider-award-1",applicantGroup:"not_confirmed",opensOn:null,closesOn:null,opensAt:null,closesAt:null,precision:"unconfirmed",observedOpenOn:null,override:null}],seedRelease:"admin-created" }; }
