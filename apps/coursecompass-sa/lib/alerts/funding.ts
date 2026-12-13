import {filterFunding,type FundingView} from "@/lib/funding/model";
import type {Listing} from "@/lib/deadlines/model";
import {parseJson} from "@/db/runtime";

export async function blockedSources(db:D1Database){
  const rows=await db.prepare("SELECT source_id,url FROM funding_source_checks WHERE status IN ('unavailable','changed')").all<{source_id:string;url:string}>();
  return new Set(rows.results.flatMap(s=>[s.source_id,s.url]));
}
export const fundingBlocked=(f:FundingView,blocked:Set<string>)=>f.reviewDue||f.sourceChanged||
  blocked.has(f.officialSourceUrl)||f.sources.some(s=>blocked.has(s.id)||blocked.has(s.url));

// Keep the exact legacy event identity and filter vocabulary, including route + group + window.
export function fundingMatches(rows:FundingView[],allowed:NonNullable<Listing["watch"]>[],blocked:Set<string>,json:string){
  const filters=parseJson<Record<string,string>>(json,{});
  const found=new Map<string,{key:string;href:string;title:string;state:string}>();
  for(const f of filterFunding(rows,new URLSearchParams(filters))){
    if((filters.fundingId&&filters.fundingId!==f.id)||fundingBlocked(f,blocked))continue;
    for(const w of f.windowStates){
      if((filters.group&&filters.group!==w.applicantGroup)||(filters.windowId&&filters.windowId!==w.id)||
        !allowed.some(a=>a.fundingId===f.id&&a.group===w.applicantGroup&&a.windowId===w.id))continue;
      if(w.status!=="closing_soon"&&w.status!=="open")continue;
      const closing=w.status==="closing_soon";
      found.set(f.id+"-"+w.id,{
        key:[f.id,w.id,f.fundingYear??"current",w.status,closing?w.closesOn:w.opensOn??w.observedOpenOn].join(":"),
        href:"/bursaries/"+f.id,state:w.status,
        title:f.name+" · "+(closing?"Closing soon":"Applications open")+" · "+w.applicantGroup.replaceAll("_"," "),
      });
    }
  }
  return found;
}
