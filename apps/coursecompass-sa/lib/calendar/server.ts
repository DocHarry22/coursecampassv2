import {getD1} from "@/db/runtime";
import {board} from "@/lib/deadlines/server";
import type {Listing} from "@/lib/deadlines/model";
import {getFundingRecords} from "@/lib/funding/server";
import {saDate} from "@/lib/funding/model";
import {digest} from "./ics";
import {changes,empty,makeEvents,orderTasks,type DocumentGroup,type Mode,type Plan,type RecordSummary,type Snapshot} from "./model";

type Owner={id:string;email:string;preview?:string};
export const accountTag=(id:string)=>digest("application-plan:"+id);
export async function readPlan(id:string){
  const row=await getD1().prepare("SELECT revision,data_json FROM application_plans WHERE owner_id=?").bind(id).first<{revision:number;data_json:string}>();
  return {version:row?.revision??0,plan:row?JSON.parse(row.data_json) as Plan:empty()};
}
export async function savePlan(owner:string,version:number,plan:Plan){
  const db=getD1(),now=new Date().toISOString();
  const result=version===0?await db.prepare("INSERT OR IGNORE INTO application_plans(owner_id,revision,data_json,updated_at) VALUES (?,1,?,?)")
    .bind(owner,JSON.stringify(plan),now).run():
    await db.prepare("UPDATE application_plans SET data_json=?,revision=revision+1,updated_at=? WHERE owner_id=? AND revision=?")
      .bind(JSON.stringify(plan),now,owner,version).run();
  return result.meta.changes===1;
}

// Only explicitly mapped notices and published funder document lists can supply requirements.
// The generic preparation guide is never promoted to an official checklist.
const ufs="https://www.ufs.ac.za/law/school-of-financial-planning-law-home/Applications-admissions-registrations/registrations-information-2026";
const municipal="https://www.polokwane.gov.za/wp-content/uploads/Advert.pdf";
function mapped(r:Listing){
  if(r.intake!==2027)return null;
  if(["cc-date-ufs-estate-2027","cc-date-ufs-investment-2027","cc-date-ufs-financial-2027"].includes(r.id)&&
    r.provider==="University of the Free State"&&r.applicant==="School of Financial Planning Law applicants")
    return {source:ufs,checked:"2026-12-13",required:["Certified identity document or passport copy","Certified qualification certificates","Certified academic transcripts"],
      conditional:["SAQA verification for each international qualification","Financial aid evidence when using funding"]};
  if(r.id==="cc-date-polokwane-2027"&&r.source===municipal&&r.provider==="Polokwane Municipality")
    return {source:municipal,checked:"2026-12-13",required:["Completed municipal bursary form","Certified applicant ID copy","Certified parents’ or guardians’ ID copies","Certified income evidence or an affidavit for unemployment","Most recent school or tertiary results","Official municipal or tribal authority residence evidence","Admission or registration letter","Current study cost breakdown","Applicant photograph"],
      conditional:["Death certificates for deceased parents","Confirmation from a registered social worker for a child-headed household"]};
  return null;
}
async function documentGroups(rows:Listing[],plan:Plan,now:Date){
  const groups:DocumentGroup[]=[];
  const funding=await getFundingRecords(getD1(),now);
  for(const r of rows){
    if(!r.current||r.review||r.sourceChanged)continue;
    const f=funding.find(x=>x.fundingYear===r.intake&&x.windows.some(w=>x.id+"-"+w.id===r.id));
    const conditional=(s:string)=>/where requested|for that route|conditional/i.test(s);
    const info=mapped(r)??(f&&f.documents.length&&!f.reviewDue&&f.publicationLevel==="limited"?
      {source:f.officialSourceUrl,checked:f.checkedOn,required:f.documents.filter(s=>!conditional(s)),conditional:f.documents.filter(conditional)}:null);
    if(!info||Date.parse(saDate(now))-Date.parse(info.checked)>45*86400000)continue;
    const key=[r.provider,r.id,r.intake,r.applicant,r.campus,r.term].join("|");
    const items=await Promise.all([...new Set([...info.required,...info.conditional])].map(async label=>{
      const id=await digest(JSON.stringify([key,info.source,label]));
      return {label,source:info.source,checked:info.checked,key:id,done:plan.checks[id]===true,conditional:info.conditional.includes(label)};
    }));
    groups.push({key:r.id,provider:r.provider,intake:r.intake,applicant:r.applicant,name:r.title,items});
  }
  return groups;
}
async function tracker(owner:Owner,rows:Listing[]){
  if(owner.preview)return [];
  const db=getD1();
  const records=await db.prepare(`SELECT a.id,a.programme_id AS target,a.status,a.updated_at AS stamp,'Course' AS kind,c.title AS title
    FROM application_records a LEFT JOIN content_records c ON c.id=a.programme_id AND c.status='verified' AND c.is_active='true' WHERE a.user_email=?
    UNION ALL SELECT a.id,a.funding_id||'-'||a.window_id,a.status,a.updated_at,'Funding',c.title
    FROM funding_applications a LEFT JOIN content_records c ON c.id=a.funding_id AND c.status='verified' AND c.is_active='true' WHERE a.user_email=?
    UNION ALL SELECT id,CASE WHEN target_type='funding' THEN target_id||'-'||window_id ELSE target_id END,state,updated_at,'Guided',title FROM guided_application_records WHERE owner_id=?
    ORDER BY stamp DESC LIMIT 300`).bind(owner.email,owner.email,owner.id).all<{id:string;target:string;status:string;stamp:string;kind:string;title:string|null}>();
  return records.results.map((r):RecordSummary=>{
    const match=rows.find(d=>d.id===r.target);
    return {id:r.id,label:r.title||match?.title||r.target.replaceAll("-"," "),status:r.status.replaceAll("_"," "),kind:r.kind,target:r.target,
      when:Number.isFinite(Date.parse(r.stamp))?saDate(new Date(r.stamp)):""};
  });
}
export async function snapshot(user:Owner,mode:Mode,canTimeline:boolean,now=new Date()){
  const {plan,version}=user.preview?{plan:empty(),version:0}:await readPlan(user.id);
  const rows=mode==="tasks"?[]:(await board(now)).list;
  const includeCalendar=mode==="agenda"||mode==="export";
  const events=includeCalendar?await Promise.all(makeEvents(rows,now).map(async e=>({...e,stamp:await digest(JSON.stringify(e))}))):[];
  const includeTasks=mode==="tasks"||mode==="timeline"||mode==="agenda";
  const records=includeTasks?await tracker(user,rows):[];
  const tasks=includeTasks?plan.tasks.map(t=>({...t,follow:canTimeline?t.follow:""})).sort(orderTasks):[];
  const groups=mode==="checklists"?await documentGroups(rows,plan,now):[];
  const data:Snapshot={owner:await accountTag(user.id),version,today:saDate(now),simulation:!!user.preview,
    tasks,records,events,groups,pins:includeCalendar?plan.pins:[],changes:includeCalendar?changes(plan.pins,events,rows,now):[]};
  return {data,plan};
}
