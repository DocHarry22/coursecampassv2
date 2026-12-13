import { z } from "zod";
import { saDate } from "@/lib/funding/model";

export const categories = { funding: "Funding", course: "Course", residence: "Residence", tvet: "TVET" };
export const states = {
  opening: "Opening", open: "Open", closing: "Closing", rolling: "Rolling",
  closed: "Closed", conflicting: "Conflicting", unknown: "Unknown",
};
export type State = keyof typeof states;
export const zone = "Africa/Johannesburg";
export const day = z.iso.date();
const instant = z.iso.datetime({offset:true}).nullish();
const text = z.string().trim().min(1).max(250);
const https = z.url({protocol:/^https$/}).refine(value => {
  try { const u = new URL(value); return !u.username && !u.password; } catch { return false; }
});
export const evidence = z.object({
  id:text, category:z.enum(["course","funding","residence","tvet"]), title:text,
  provider:text, applicant:text, campus:z.string().max(200).default(""),
  intake:z.number().int().min(2000).max(2100), term:z.string().max(80).default(""),
  source:https, checked:day, timezone:text.default(zone), summary:z.string().max(2000).default(""),
  openingDate:day.nullish(), closingDate:day.nullish(), opensAt:instant, closesAt:instant,
  rolling:z.boolean().default(false), closed:z.boolean().default(false), review:z.boolean().default(false),
  sourceChanged:z.boolean().default(false),
  watch:z.object({fundingId:text,group:text,windowId:text}).optional(),
}).superRefine((v,ctx)=>{
  const invalid = () => ctx.addIssue({code:"custom", message:"Inconsistent provider dates"});
  try {
    const local = new Intl.DateTimeFormat("en-CA",{timeZone:v.timezone});
    for (const [date,at] of [[v.openingDate,v.opensAt],[v.closingDate,v.closesAt]]) {
      if (at && (!date || local.format(new Date(at))!==date)) invalid();
    }
    if ((v.openingDate && v.closingDate && v.openingDate>v.closingDate)
      || (v.opensAt && v.closesAt && Date.parse(v.opensAt)>=Date.parse(v.closesAt))
      || (v.rolling && v.closingDate)) invalid();
  } catch { invalid(); }
});
export type Evidence = z.infer<typeof evidence>;
export type Listing = Evidence & { sources:Evidence[]; state:State; current:boolean; event:string; allClosingsPast:boolean };
const normal = (s:string|number)=>String(s).trim().replace(/[_\s]+/g," ").toLowerCase();
export const scope = (r:Evidence)=>JSON.stringify([r.category,r.provider,r.title,r.applicant,r.intake,r.term,r.campus].map(normal));
const distinct = (values:unknown[])=>new Set(values.filter(v=>v!==null && v!==undefined)).size>1;
const dateInSA = (d?:string|null, at?:string|null)=>at ? saDate(new Date(at)) : d;
export function dates(r:Evidence) {
  return [dateInSA(r.openingDate,r.opensAt),dateInSA(r.closingDate,r.closesAt)].filter((d):d is string=>!!d);
}

// Never derive an instant from a calendar day. ISO days compare in the provider's zone.
export function reconcile(rows: Evidence[], now = new Date()):Listing[] {
  const groups = new Map<string,Evidence[]>();
  const today = saDate(now);
  for (const row of rows) {
    if (row.checked>today) continue;
    const k=scope(row);
    const list=groups.get(k) ?? [];
    list.push(row);
    groups.set(k,list);
  }
  const result: Listing[]=[];
  for (const group of groups.values()) {
    const sources = group.sort((a,b)=>b.checked.localeCompare(a.checked));
    const best = {...sources[0]};
    const conflict = ["openingDate","closingDate","timezone"].some(k=>distinct(sources.map(s=>s[k as keyof Evidence])))
      || [true,false].some(start=>distinct(sources.map(s=>start?s.opensAt:s.closesAt).map(t=>t?Date.parse(t):null)))
      || (sources.some(s=>s.rolling) && sources.some(s=>s.closingDate));
    for (const key of ["openingDate","closingDate","opensAt","closesAt"] as const)
      best[key]=sources.find(s=>s[key])?.[key];
    best.rolling=sources.some(s=>s.rolling);
    const local=new Intl.DateTimeFormat("en-CA",{timeZone:best.timezone}).format(now);
    const past = best.intake<Number(local.slice(0,4)) || (best.closesAt ? now.getTime()>=Date.parse(best.closesAt) : best.closingDate && local>best.closingDate);
    const before = best.opensAt ? now.getTime()<Date.parse(best.opensAt) : best.openingDate && local<=best.openingDate;
    const stale = sources.some(s=>s.review || s.sourceChanged) || Date.parse(today)-Date.parse(best.checked)>45*86400000;
    let state:State;
    if (conflict || !evidence.safeParse(best).success) state="conflicting";
    else if (sources.some(s=>s.sourceChanged) && !sources.some(s=>s.closed)) state="unknown";
    else if (past || sources.some(s=>s.closed)) state="closed";
    else if (stale) state="unknown";
    else if (before) state="opening";
    else if (best.rolling) state="rolling";
    else if (best.closingDate) state=(!best.openingDate || Date.parse(best.closingDate)-Date.parse(local)<=7*86400000) ? "closing" : "open";
    else state="unknown";
    // A closing date can be verified even when no opening date was supplied.
    const current=["opening","open","closing"].includes(state);
    const event=(state==="opening"?dateInSA(best.openingDate,best.opensAt):dateInSA(best.closingDate,best.closesAt)) || "";
    const watches=sources.flatMap(s=>s.watch?[s.watch]:[]);
    const watch=distinct(watches.map(w=>JSON.stringify(w))) ? undefined : watches[0];
    const allClosingsPast=state==="conflicting" && sources.every(s=>s.closesAt
      ? now.getTime()>=Date.parse(s.closesAt)
      : !!s.closingDate && new Intl.DateTimeFormat("en-CA",{timeZone:s.timezone}).format(now)>s.closingDate);
    result.push({...best,sources,state,current,event,review:stale,allClosingsPast,
      sourceChanged:sources.some(s=>s.sourceChanged),
      watch:current && watch && best.closingDate ? watch : undefined});
  }
  const rank=(r:Listing)=>r.current?0:({rolling:1,conflicting:2,unknown:3,closed:4} as Partial<Record<State,number>>)[r.state]??5;
  return result.sort((a,b)=>rank(a)-rank(b) || (a.state==="closed"? -1:1)*a.event.localeCompare(b.event) || a.title.localeCompare(b.title));
}
