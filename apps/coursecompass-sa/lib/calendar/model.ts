import {saDate} from "../funding/model";
import type {Listing} from "../deadlines/model";

export const modes={
  agenda:"personal_deadline_calendar",checklists:"provider_document_checklists",
  timeline:"application_timeline",export:"calendar_export",tasks:"manual_application_tracker",
} as const;
export type Mode=keyof typeof modes;
export const labels={agenda:"Calendar",checklists:"Checklists",timeline:"Timeline",export:"Export",tasks:"Manual tasks"};
export const pathFor=(v:Mode)=>v==="agenda"?"/calendar":"/calendar?view="+v;
export type Task={id:string;title:string;due:string;priority:"High"|"Normal"|"Low";note:string;done:boolean;follow:string;link:string};
export type RecordSummary={id:string;label:string;status:string;when:string;kind:string;target:string};
export type Deadline={
  key:string;stamp?:string;date:string;at:string|null;provider:string;title:string;intake:number;applicant:string;
  source:string;checked:string;category:Listing["category"];boundary:"Opens"|"Closes";target:string;
};
export type DocumentGroup={key:string;name:string;provider:string;intake:number;applicant:string;
  items:{label:string;source:string;checked:string;key:string;done:boolean;conditional:boolean}[]};
export type Plan={tasks:Task[];pins:Deadline[];checks:Record<string,boolean>};
export type Snapshot={
  version:number;today:string;owner:string;simulation:boolean;tasks:Task[];records:RecordSummary[];
  events:Deadline[];pins:Deadline[];changes:{prior:Deadline;current?:Deadline;reason:string}[];groups:DocumentGroup[];
};
export const empty=():Plan=>({tasks:[],pins:[],checks:{}});
export function eventStamp(e:Deadline){return e.stamp??[e.date,e.at??"",e.checked].join("|");}
export function dayText(day:string){
  return new Date(day+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
}
export function timeText(e:Deadline){
  return e.at?new Date(e.at).toLocaleTimeString("en-GB",{timeZone:"Africa/Johannesburg",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})+" SAST":"Time not stated";
}
export function disposition(task:Task,today:string){
  return task.done?"Complete":task.due<today?"Overdue":task.due===today?"Due today":"Upcoming";
}
export const orderTasks=(a:Task,b:Task)=>Number(a.done)-Number(b.done)||a.due.localeCompare(b.due)||
  ["High","Normal","Low"].indexOf(a.priority)-["High","Normal","Low"].indexOf(b.priority);
export function makeEvents(rows:Listing[],now:Date){
  const events:Deadline[]=[];
  for(const row of rows){
    if(!row.current||row.review||row.sourceChanged||row.closed)continue;
    for(const boundary of ["Opens","Closes"] as const){
      const opening=boundary==="Opens";
      const at=(opening?row.opensAt:row.closesAt)??null;
      const local=opening?row.openingDate:row.closingDate;
      if(!local|| (at?Date.parse(at)<=now.getTime():local<new Intl.DateTimeFormat("en-CA",{timeZone:row.timezone}).format(now)))continue;
      const source=row.sources.find(s=>at?(opening?s.opensAt:s.closesAt)===at:(opening?s.openingDate:s.closingDate)===local);
      if(!source||Date.parse(saDate(now))-Date.parse(source.checked)>45*86400000)continue;
      const target=row.id;
      events.push({key:[target,row.category,row.intake,boundary].join(":"),target,boundary,date:at?saDate(new Date(at)):local,at,
        title:row.title,provider:row.provider,intake:row.intake,category:row.category,applicant:[row.applicant,row.campus,row.term].filter(Boolean).join(" · "),
        source:source.source,checked:source.checked});
    }
  }
  const keys=new Set(events.map(e=>e.key));
  if(keys.size!==events.length)throw new Error("Ambiguous event identity");
  return events.sort((a,b)=>a.date.localeCompare(b.date)||(a.at?Date.parse(a.at):Infinity)-(b.at?Date.parse(b.at):Infinity)||a.title.localeCompare(b.title));
}
export function changes(pins:Deadline[],events:Deadline[],rows:Listing[],now:Date):Snapshot["changes"]{
  const result:Snapshot["changes"]=[];
  for(const prior of pins){
    const current=events.find(x=>x.key===prior.key);
    if(current){
      if(prior.date!==current.date||prior.at!==current.at||prior.applicant!==current.applicant||prior.provider!==current.provider||
        prior.title!==current.title||prior.source!==current.source)
        result.push({prior,current,reason:"Provider date or details changed"});
    }else{
      const row=rows.find(r=>r.id===prior.target&&r.intake===prior.intake&&r.category===prior.category);
      const past=prior.at?Date.parse(prior.at)<=now.getTime():prior.date<saDate(now);
      result.push({prior,reason:!row?"Withdrawn or no longer listed":row.state==="conflicting"?"Sources disagree":row.review||row.sourceChanged?"Source needs review":
        past?"Date passed":row.state==="closed"?"Closed by provider":"Date no longer verified"});
    }
  }
  return result;
}
