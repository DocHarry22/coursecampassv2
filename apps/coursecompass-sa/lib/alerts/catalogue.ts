import {reviewedInputs} from "@/lib/deadlines/server";
import {saDate} from "@/lib/funding/model";
import {sourceReviewDue} from "@/lib/catalogue/model";
import {makeEvents} from "@/lib/calendar/model";
import {blockedSources,fundingBlocked} from "./funding";
import {matches,type Fact,type Kind,type Selector} from "./model";

type Owner={id:string;email:string};
type Approval={id:string;verified:string;approved:string};
export async function catalogue(db:D1Database,now:Date,bootstrap=false){
  const {list,funds,offerings}=await reviewedInputs(now,db,bootstrap);
  const blocked=await blockedSources(db);
  const evidence=await db.prepare(
    "SELECT c.id,v.last_verified_at AS verified,v.updated_at AS approved FROM content_records c JOIN verification_records v ON c.id=v.record_id AND c.record_type=v.record_type WHERE c.record_type IN ('bursary','scholarship','programme','deadline') AND c.status='verified' AND c.is_active='true' AND v.status='verified' AND julianday(v.updated_at)>=julianday(c.updated_at)"
  ).all<Approval>();
  const approvals=new Map(evidence.results.map(x=>[x.id,x]));
  const today=saDate(now),facts=new Map<string,Fact>(),stale=new Set<string>();
  const closings=makeEvents(list,now).filter(e=>e.boundary==="Closes");
  const rows=new Map(list.map(x=>[x.id,x]));
  function add(id:string,fields:Omit<Fact,"approved"|"at"|"close">,skip:boolean){
    const proof=approvals.get(id),deadline=closings.find(d=>d.target===fields.key);
    if(!proof||skip||fields.checked>today||proof.verified.slice(0,10)>today||
      blocked.has(fields.source)||blocked.has(deadline?.source??"")||
      !/^cc-[a-z0-9-]+$/.test(fields.key)||!fields.source.startsWith("https://")){
      stale.add(fields.key);return;
    }
    const fact={...fields,approved:proof.approved,close:deadline?.date??"",at:deadline?.at??""};
    if(deadline){fact.source=deadline.source;fact.checked=deadline.checked;}
    facts.set(fact.key,fact);
  }
  const known=new Set<string>();
  for(const o of offerings){
    known.add(o.id);
    const r=rows.get(o.id);
    if(o.intakeYear<Number(today.slice(0,4)))continue;
    const aps=o.requirements.minimumAps;
    add(o.id,{key:o.id,provider:o.institutionName,title:o.name,category:r?.category==="tvet"?"tvet":"course",
      intake:o.intakeYear,scope:[o.campus,o.province,o.studyMode].join(" · "),source:o.officialCourseUrl,
      checked:o.reviewedOn,href:"/courses/"+o.id,details:o.studyField+" · "+(aps==null?"APS not verified":"Minimum APS "+aps)},
      sourceReviewDue(o,now)||!!r?.sourceChanged||r?.state==="conflicting"||!!r?.review);
  }
  for(const f of funds)for(const w of f.windowStates){
    const key=f.id+"-"+w.id,r=rows.get(key);known.add(key);
    if(!f.fundingYear||w.override||f.publicationLevel!=="limited"||f.applicationMode==="credit_application")continue;
    if(!r?.current){
      if(r?.review||r?.sourceChanged||r?.state==="conflicting"||fundingBlocked(f,blocked))stale.add(key);
      continue;
    }
    add(f.id,{key,category:r.category,provider:f.provider,title:f.name,scope:r.applicant,intake:f.fundingYear,
      href:"/bursaries/"+f.id,source:f.officialSourceUrl,checked:f.checkedOn,
      details:[f.fundingType.replaceAll("_"," "),...f.fieldIds.slice().sort(),...Object.keys(f.coverage).filter(k=>f.coverage[k]==="conditional").sort()].join(" · ")},
      fundingBlocked(f,blocked)||!closings.some(d=>d.target===key));
  }
  for(const r of list){
    if(known.has(r.id))continue;
    if(!r.current){if(r.review||r.sourceChanged||r.state==="conflicting")stale.add(r.id);continue;}
    add(r.id,{key:r.id,category:r.category,title:r.title,provider:r.provider,intake:r.intake,
      scope:[r.applicant,r.campus,r.term].filter(Boolean).join(" · "),details:r.category,
      source:r.source,checked:r.checked,href:"/application-deadlines?record="+encodeURIComponent(r.id)+"#"+encodeURIComponent(r.id)},false);
  }
  return {facts,stale,funds,blocked,allowed:list.flatMap(r=>r.watch?[r.watch]:[])};
}
export type Inputs=Awaited<ReturnType<typeof catalogue>>;
export async function tracked(db:D1Database,user:Owner){
  const links=await db.prepare("SELECT item_id AS item FROM favourites WHERE user_email=? AND item_type='programme' UNION SELECT programme_id FROM application_records WHERE user_email=? UNION SELECT funding_id||'-'||window_id FROM funding_applications WHERE user_email=?").bind(user.email,user.email,user.email).all<{item:string}>();
  const plan=await db.prepare("SELECT data_json FROM application_plans WHERE owner_id=?").bind(user.id).first<{data_json:string}>();
  const pins=plan?JSON.parse(plan.data_json).pins as {target:string}[]:[];
  return new Set([...links.results.map(x=>x.item),...pins.map(p=>p.target)]);
}
export function relevant(inputs:Inputs,links:Set<string>,kind:Kind,selector:Selector){
  return Array.from(inputs.facts.values()).filter(f=>kind==="shortlist"?links.has(f.key):
    kind==="reminders"?selector.target===f.key:matches(selector,f));
}
