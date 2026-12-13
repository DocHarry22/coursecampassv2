import { getD1 } from "@/db/runtime";
import { getPublishedContent } from "@/lib/managed-content";
import { getPublishedOfferings } from "@/lib/catalogue/server";
import { getFundingRecords } from "@/lib/funding/server";
import { type FundingView, dateReviews } from "@/lib/funding/model";
import { evidence, reconcile, type Evidence, type Listing } from "./model";
import records from "./release.json";
import tvetReview from "./tvet-review.json";

export const checked="2026-12-13";

// Like the existing funding release, import once and never re-enable a withdrawal.
// Only the reviewed manifest enters here. Discovery and monitor output cannot write dates.
export async function ensureDates(database=getD1()) {
  await importReview(database,"dates-2026-12-13",records);
  await importReview(database,"dates-tvet-2026-12-13",tvetReview);
}

async function importReview(database:D1Database,release:string,rows:object[]) {
  const actor="release:"+release;
  if (await database.prepare("SELECT key FROM platform_settings WHERE key=?").bind(release).first()) return;
  const at=new Date().toISOString();
  const batch:D1PreparedStatement[]=[];
  for (const raw of rows) {
    const r=evidence.parse(raw);
    const payload=JSON.stringify({...raw,academicYear:String(r.intake),officialSourceUrl:r.source,seedRelease:release});
    batch.push(database.prepare(`INSERT OR IGNORE INTO content_records
      (id,record_type,slug,title,payload_json,status,is_active,created_by_email,updated_by_email,created_at,updated_at)
      VALUES (?,'deadline',?,?,?,'verified','true',?,?,?,?)`).bind(r.id,r.id,r.title,payload,actor,actor,at,at),
    database.prepare(`INSERT OR IGNORE INTO verification_records
      (id,record_type,record_id,status,source_title,source_url,source_organisation,academic_year,last_verified_at,verified_by_email,notes,created_at,updated_at)
      SELECT ?,'deadline',id,'verified',?,?,?,?,?,?,?,?,? FROM content_records
      WHERE id=? AND record_type='deadline' AND created_by_email=? AND payload_json=?`)
      .bind("evidence:"+r.id,r.title,r.source,r.provider,String(r.intake),r.checked,actor,r.summary,at,at,r.id,actor,payload));
  }
  batch.push(database.prepare("INSERT OR IGNORE INTO platform_settings(key,value_json,updated_by_email,updated_at) VALUES(?,?,?,?)")
    .bind(release,JSON.stringify({checked}),actor,at),
    database.prepare(`INSERT OR IGNORE INTO audit_logs (id,actor_email,action,entity_type,entity_id,module,detail_json,created_at)
      VALUES (?,?,'deadline.bootstrap','deadline_release',?,'deadlines',?,?)`).bind(release,actor,release,JSON.stringify({checked,overwrite:false}),at));
  if ((await database.batch(batch)).some(x=>!x.success)) throw new Error("Deadline import incomplete");
}

async function published(database:D1Database) {
  const rows=await getPublishedContent("deadline",true,database);
  return rows.flatMap(r=>{
    const p=r.payload;
    const item=evidence.safeParse({...p,id:r.id,title:r.title,watch:undefined,
      provider:p.provider || r.sourceOrganisation,source:r.sourceUrl,checked:r.lastVerifiedAt?.slice(0,10),
      intake:Number(r.academicYear), applicant:p.applicant || p.applicantGroup});
    return item.success && (!p.intake || Number(p.intake)===item.data.intake) ? [item.data] : [];
  });
}

function fundingRows(rows:FundingView[],now:Date) {
  const result:Evidence[]=[];
  for (const f of rows) {
    if (f.publicationLevel!=="limited" || !f.fundingYear || f.applicationMode==="credit_application") continue;
    for (const w of f.windowStates) {
      if (w.override==="withdrawn") continue;
      const checks=dateReviews(f,w,now);
      const row=evidence.safeParse({
        id:f.id+"-"+w.id,category:f.fundingType==="residence_support"?"residence":"funding",title:f.name,
        provider:f.provider,intake:f.fundingYear,applicant:w.applicantGroup.replaceAll("_"," "),
        source:f.officialSourceUrl,checked:f.checkedOn,openingDate:w.opensOn,closingDate:w.closesOn,
        opensAt:w.opensAt,closesAt:w.closesAt,closed:!!w.override,
        review:f.reviewDue || w.precision==="unconfirmed", sourceChanged:f.sourceChanged,
        summary:checks[0]?.label ?? "",
        watch:!f.reviewDue && ["upcoming","open","closing_soon"].includes(w.status) && w.closesOn
          ? {fundingId:f.id,group:w.applicantGroup,windowId:w.id} : undefined,
      });
      if (!row.success) continue;
      // A changed stored date and a separate review of the old date must disagree
      // until the window evidence is reconciled.
      result.push(row.data);
      for (const c of checks) result.push(evidence.parse({...row.data,source:c.source,checked:c.checked,
        openingDate:c.openingDate,closingDate:c.closingDate,opensAt:null,closesAt:null,watch:undefined}));
    }
  }
  return result;
}

export async function supportedWatches(rows:FundingView[], database:D1Database, now:Date) {
  const all=reconcile([...await published(database),...fundingRows(rows,now)],now);
  return all.flatMap(r=>r.watch?[r.watch]:[]);
}

export function summary(list:Listing[]) {
  return {current:list.filter(r=>r.current).length, latest:list.map(r=>r.checked).sort().at(-1) ?? checked};
}

export async function board(now=new Date(),database=getD1()) {
  const {list}=await reviewedInputs(now,database,true);
  return {list,...summary(list)};
}

export async function reviewedInputs(now:Date,database:D1Database,bootstrap=false){
  // A failed input can hide a conflict, so a partial list cannot make a count or grant a watch.
  if(bootstrap)await ensureDates(database);
  const [managed,funds,offerings]=await Promise.all([published(database),getFundingRecords(database,now,bootstrap),getPublishedOfferings(database,bootstrap)]);
  const courses:Evidence[]=[];
  for (const o of offerings) {
    const a=o.application;
    const sources=o.sources.filter(s=>s.kind==="applications" && s.year===o.intakeYear && s.accessMethod!=="unavailable");
    for (const s of sources) {
      // The v48 UJ source explicitly states noon. Do not assign it to another cycle.
      const noon=o.institutionId==="uj" && o.intakeYear===2027 && a.closingDate==="2026-10-31"
        && s.section==="Application dates: 1 April to 31 October 2026 at 12:00.";
      const r=evidence.safeParse({id:o.id,category:o.institutionId==="northern-cape-rural-tvet"?"tvet":"course",title:o.name,provider:o.institutionName,
        ...(noon?{openingDate:"2026-04-01",closesAt:"2026-10-31T12:00:00+02:00"}:{}),
        applicant:o.studyMode,campus:o.campus,intake:o.intakeYear,checked:[a.checkedOn,s.checkedOn].sort()[0],
        source:s.url,closed:a.status==="closed",summary:s.section,closingDate:o.confidence?.deadline==="unknown"?null:a.closingDate,
        review:a.status==="unknown" || o.confidence?.deadline==="unknown"});
      if(r.success) courses.push(r.data);
    }
  }
  const list=reconcile([...managed,...courses,...fundingRows(funds,now)],now);
  return {list,funds,offerings};
}
