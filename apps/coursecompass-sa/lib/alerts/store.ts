import {getD1} from "@/db/runtime";
import {digest} from "@/lib/calendar/ics";
import {catalogue,tracked} from "./catalogue";
import {changed,label,type Evidence,type Kind,type Rule,type Snapshot,type Fact,type Hours} from "./model";
import {saDate} from "@/lib/funding/model";

export type Owner={id:string;email:string;preview?:string};
export const tag=(id:string)=>digest("manage-alerts:"+id);
export async function rules(db:D1Database,id:string){
  const {results}=await db.prepare("SELECT id,kind,selector,enabled,revision,baseline,checked_at AS checked FROM alert_rules WHERE owner_id=? ORDER BY created_at DESC,id")
    .bind(id).all<{id:string;kind:Kind;selector:string;enabled:number;revision:number;checked:string|null;baseline:string}>();
  return results.map(({baseline,...r}):Rule & {seen:Fact[]}=>({...r,enabled:!!r.enabled,selector:JSON.parse(r.selector),seen:JSON.parse(baseline)}));
}
export async function hours(db:D1Database,id:string):Promise<Hours>{
  return await db.prepare("SELECT start_hour AS start,end_hour AS end FROM alert_hours WHERE owner_id=?").bind(id).first<Hours>()??{start:0,end:0};
}
export async function notices(db:D1Database,email:string){
  const {results}=await db.prepare("SELECT n.id,n.title,n.href,n.created_at AS created,n.read_at,d.evidence FROM funding_notifications n LEFT JOIN alert_details d ON d.notification_id=n.id WHERE n.user_email=? AND d.dismissed_at IS NULL ORDER BY n.created_at DESC,n.id LIMIT 100")
    .bind(email).all<{id:string;title:string;href:string;created:string;read_at:string|null;evidence:string|null}>();
  return results.map(({read_at,evidence,...n})=>({...n,read:!!read_at,detail:evidence?JSON.parse(evidence) as Evidence:null}));
}
export async function snapshot(user:Owner,now:Date,canSelect:boolean,canTrack:boolean):Promise<Snapshot>{
  const db=getD1(),inputs=await catalogue(db,now,true),sim=!!user.preview;
  const saved=sim?[]:await rules(db,user.id);
  const free=sim?[]:(await db.prepare("SELECT id,filters_json,enabled FROM funding_watches WHERE user_email=? ORDER BY created_at DESC").bind(user.email).all<{id:string;filters_json:string;enabled:number}>()).results;
  const inbox=sim?[]:await notices(db,user.email);
  const followed=sim?new Set<string>():await tracked(db,user);
  return {owner:await tag(user.id),simulation:sim,today:saDate(now),
    hours:sim?{start:0,end:0}:await hours(db,user.id),
    free:free.map(w=>({id:w.id,filters:JSON.parse(w.filters_json),enabled:!!w.enabled})),
    rules:saved.map(r=>({id:r.id,revision:r.revision,enabled:r.enabled,kind:r.kind,selector:r.selector,checked:r.checked})),
    items:inbox.map(n=>{
      const previous=n.detail?.current,f=previous&&inputs.facts.get(previous.key);
      return {...n,stale:!!previous&&(!f||(n.detail?.type==="funding"?previous.close!==f.close||previous.at!==f.at:changed(previous,f)))};
    }),
    choices:canSelect?Array.from(inputs.facts.values()).filter(f=>f.close).map(f=>({key:f.key,title:label(f),close:f.close,category:f.category})).sort((a,b)=>a.close.localeCompare(b.close)):[],
    tracked:canTrack?[...followed].filter(k=>inputs.facts.has(k)).length:0,
    stale:inputs.stale.size};
}
export async function personalExport(id:string,email:string){
  const db=getD1();
  return {hours:await hours(db,id),rules:await rules(db,id),evidence:(await db.prepare("SELECT d.* FROM alert_details d JOIN funding_notifications n ON n.id=d.notification_id WHERE n.user_email=?").bind(email).all()).results};
}

// The unique owner + event index is shared with legacy notifications. The opt-in is
// rechecked in the same database statement, including the rule's optimistic revision.
export function inserts(db:D1Database,email:string,guard:{id:string;revision?:number},key:string,title:string,detail:Evidence){
  const free=guard.revision===undefined;
  const predicate=free?"SELECT 1 FROM funding_watches WHERE id=? AND user_email=? AND enabled=1":
    "SELECT 1 FROM alert_rules a JOIN user_accounts u ON u.id=a.owner_id WHERE a.id=? AND u.email=? AND a.enabled=1 AND a.revision=? AND u.status='active'";
  const args=free?[guard.id,email]:[guard.id,email,guard.revision!];
  const id=crypto.randomUUID();
  return [
    db.prepare("INSERT OR IGNORE INTO funding_notifications(id,user_email,event_key,title,href,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS ("+predicate+")")
      .bind(id,email,key,title,detail.current.href,detail.observed,...args),
    db.prepare("INSERT INTO alert_details(notification_id,evidence) SELECT id,? FROM funding_notifications WHERE user_email=? AND event_key=? AND EXISTS ("+predicate+") ON CONFLICT(notification_id) DO UPDATE SET evidence=excluded.evidence WHERE json_extract(alert_details.evidence,'$.type')='funding' AND json_extract(excluded.evidence,'$.type')='change' AND alert_details.dismissed_at IS NULL")
      .bind(JSON.stringify(detail),email,key,...args)
  ];
}
