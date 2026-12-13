import { fieldLabel, type DiscoveryRow } from "@/lib/catalogue/discovery";
import type { CourseSearchParams } from "@/lib/courses/course-types";
export const sortOptions = [["best-match", "Course Name A–Z"], ["lowest-aps", "Lowest listed APS (scales differ)"], ["lowest-fees", "Lowest fee scenario"], ["institution-name", "Institution Name A–Z"]] as const;
type Option = [string,string];
type Key = "institution"|"field"|"province"|"campus"|"qualification"|"intake"|"studyMode"|"duration"|"aps";
export type Filters = {key:Key;label:string;options:Option[];disabled?:boolean}[];

export function publishedFilters(rows:DiscoveryRow[],params:CourseSearchParams):Filters {
  const options = (key:Exclude<Key,"aps"|"duration">,all:string):Option[]=>{
    const values = new Map(rows.map(row=>[row[key],key==="institution"?row.provider:
      ["field","qualification"].includes(key)?fieldLabel(row[key]):key==="studyMode"?row.studyMode.replace(/^./,c=>c.toUpperCase()):row[key]]));
    return [["",all], ...[...values].sort((a,b)=>a[1].localeCompare(b[1]))];
  };
  const scores = rows.filter(row=>row.institution===params.institution && row.aps!==null).map(row=>row.aps!);
  const durations = [...new Set(rows.flatMap(r=>r.duration===null?[]:[r.duration<1?0:Math.min(5,r.duration)]))].sort((a,b)=>a-b);
  const filters:Filters = [
    {key:"institution",label:"Institution",options:options("institution","All published institutions")},
    {key:"field",label:"Field",options:options("field","All fields")},
    {key:"province",label:"Province",options:options("province","All provinces")},
    {key:"campus",label:"Campus",options:options("campus","All campuses")},
    {key:"qualification",label:"Qualification",options:options("qualification","All qualifications")},
    {key:"intake",label:"Intake",options:options("intake","All intakes")},
    {key:"studyMode",label:"Study mode",options:options("studyMode","All modes")},
    {key:"duration",label:"Duration",options:[["","Any duration"],...durations.map((n):Option=>n===0?["under-1","Under 1 year"]:n===5?["5-plus","5 years or more"]:[String(n),n===1?"1 year":n+" years"])]},
    {key:"aps",label:"Maximum listed APS",disabled:!scores.length,options:[["",!params.institution?"Select institution":scores.length?"All scores":"No APS recorded"],
      ...[...new Set([...scores,...(scores.length?[20,25,28,30,32,34,35,36,40,42,50,56]:[])])].sort((a,b)=>a-b).map((n):Option=>[String(n),"Up to APS "+n])]}
  ];
  // Keep a stale deep link visible and removable, even after a withdrawal.
  for (const f of filters) if(params[f.key] && !f.options.some(([v])=>v===params[f.key]))
    f.options.push([params[f.key],fieldLabel(params[f.key])+" (check filter)"]);
  const aps = filters.find(f=>f.key==="aps");
  if (aps) aps.options.sort(([a],[b])=>Number(a)-Number(b));
  return filters;
}
