export const views={
  inbox:"funding_watch",searches:"saved_search_updates",shortlist:"shortlist_change_monitor",
  reminders:"personalised_reminders",digest:"change_digest",
} as const;
export type View=keyof typeof views;
export type Kind=Exclude<View,"digest"|"inbox">;
export const headings:Record<View,string>={inbox:"Manage alerts",searches:"Saved searches",shortlist:"Shortlist",reminders:"Reminders",digest:"Digest"};
export const link=(v:View)=>v==="inbox"?"/alerts":"/alerts?view="+v;
export const categories={all:"All catalogues",course:"Courses",funding:"Funding",residence:"Residence",tvet:"TVET"};
export const offsets=[0,1,3,7,14,30];
export type Selector={category?:keyof typeof categories;q?:string;target?:string;offset?:number};
export type Rule={id:string;kind:Kind;selector:Selector;enabled:boolean;revision:number;checked:string|null};
export type Hours={start:number;end:number};
export function quiet(h:Hours,now:Date){
  const hour=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Johannesburg",hour:"2-digit",hourCycle:"h23"}).format(now));
  return h.start===h.end?false:h.start<h.end?hour>=h.start&&hour<h.end:hour>=h.start||hour<h.end;
}
export const localTime=(at:string)=>new Date(at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"})+" SAST";
export const offsetText=(n:number)=>n===0?"On the day":n===1?"1 day before":n+" days before";
export type Fact={
  key:string;category:Exclude<keyof typeof categories,"all">;title:string;provider:string;intake:number;scope:string;
  href:string;source:string;checked:string;approved:string;close:string;at:string;details:string;
};
export type Evidence={type:"match"|"change"|"reminder"|"funding";current:Fact;previous?:Fact;why:string;observed:string};
export type Notice={id:string;title:string;href:string;read:boolean;created:string;detail:Evidence|null;stale:boolean};
export type Snapshot={
  owner:string;simulation:boolean;hours:Hours;rules:Rule[];free:{id:string;filters:Record<string,string>;enabled:boolean}[];
  items:Notice[];choices:{key:string;title:string;close:string;category:Fact["category"]}[];
  tracked:number;stale:number;today:string;
};
export const label=(f:Fact)=>[f.title,f.scope,String(f.intake)].filter(Boolean).join(" · ");
export const deadline=(f:Fact)=>f.at?localTime(f.at):f.close||"No verified date";
export const matches=(selector:Selector,f:Fact)=>
  (selector.category==="all"||selector.category===f.category)&&
  [f.title,f.provider,f.scope,f.details,String(f.intake)].join(" ").toLowerCase().includes(selector.q??"");
export const changed=(a:Fact,b:Fact)=>a.title!==b.title||a.provider!==b.provider||a.intake!==b.intake||
  a.scope!==b.scope||a.close!==b.close||a.at!==b.at||a.details!==b.details;
export function explain(a:Fact,b:Fact){
  if(a.close!==b.close||a.at!==b.at)return "Closing date changed from "+deadline(a)+" to "+deadline(b)+". Check your preparation dates and replace any old calendar entry.";
  if(a.details!==b.details)return "Previously "+a.details+". Now "+b.details+". Check whether this still fits your plans.";
  return "Previously "+label(a)+". Now "+label(b)+". Confirm the route and intake with the provider.";
}
