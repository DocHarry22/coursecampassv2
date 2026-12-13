import {getD1} from "@/db/runtime";
import {getFeatureAccess} from "@/lib/access/policy";
import {getUserEntitlements} from "@/lib/access/server";
import {currentPolicy} from "@/lib/access/revisions";
import {digest} from "@/lib/calendar/ics";
import {saDate} from "@/lib/funding/model";
import {catalogue,relevant,tracked} from "./catalogue";
import {fundingMatches} from "./funding";
import {changed,deadline,explain,quiet,views,type Fact,type Evidence,type Rule} from "./model";
import {hours,inserts,rules} from "./store";

type Candidate={key:string;guard:Rule;detail:Evidence;title:string};
// One explicit operator batch. Never invoked by a render, login or learner API.
// The caller passes the returned numeric cursor to continue. Only counts leave this job.
export async function runAlerts({dryRun=true,after=0,now=new Date()}:{dryRun?:boolean;after?:number;now?:Date}={}){
  const db=getD1(),at=now.toISOString(),today=saDate(now);
  const policy=await currentPolicy();
  const inputs=await catalogue(db,now,!dryRun);
  const users=(await db.prepare("SELECT u.rowid AS cursor,u.id,u.email FROM user_accounts u WHERE u.rowid>? AND u.status='active' AND EXISTS (SELECT 1 FROM alert_rules r WHERE r.owner_id=u.id AND r.enabled=1) ORDER BY u.rowid LIMIT 11")
    .bind(after).all<{id:string;email:string;cursor:number}>()).results;
  const stats={dryRun,asOf:at,owners:0,stale:inputs.stale.size,quiet:0,ineligible:0,held:0,duplicates:0,wouldCreate:0,created:0,next:users.length>10?users[9].cursor:null};
  for(const user of users.slice(0,10)){
    stats.owners++;
    if(quiet(await hours(db,user.id),now)){stats.quiet++;continue;}
    const access=await getUserEntitlements(user,{now,policy});
    if(access.degraded)throw Error("Plan check unavailable");
    const links=await tracked(db,user),free=new Map<string,{key:string;state:string}>();
    const watches=await db.prepare("SELECT filters_json FROM funding_watches WHERE user_email=? AND enabled=1").bind(user.email).all<{filters_json:string}>();
    for(const w of watches.results)for(const [id,event] of fundingMatches(inputs.funds,inputs.allowed,inputs.blocked,w.filters_json))free.set(id,event);
    const wanted=new Map<string,Candidate>();
    const updates:D1PreparedStatement[]=[];
    for(const rule of await rules(db,user.id)){
      if(!rule.enabled)continue;
      if(!getFeatureAccess(access,views[rule.kind]).allowed){stats.ineligible++;continue;}
      const seen=new Map(rule.seen.map(f=>[f.key,f]));
      const current=relevant(inputs,links,rule.kind,rule.selector);
      const retained=rule.seen.filter(f=>!inputs.facts.has(f.key)&&(rule.kind!=="shortlist"||links.has(f.key)));
      const next:Fact[]=[...retained];
      for(const f of current){
        const old=seen.get(f.key),diff=!!old&&changed(old,f);
        // Editing a published payload alone cannot authorise a notice.
        if(old&&diff&&Date.parse(f.approved)<=Date.parse(old.approved)){
          next.push(old);stats.held++;continue;
        }
        next.push(f);
        const delta=f.close?(Date.parse(f.close)-Date.parse(today))/86400000:-1;
        const due=rule.kind==="reminders"&&rule.selector.offset===delta&&(!f.at||Date.parse(f.at)>now.getTime());
        const moved=old&&(f.close!==old.close||f.at!==old.at);
        const type=diff&&(rule.kind!=="reminders"||moved)?"change":
          !old&&rule.kind==="searches"?"match":due?"reminder":null;
        if(!type)continue;
        let why:string;
        if(type==="change")why=explain(old!,f);
        else if(type==="match")why="A newly reviewed listing matches your saved search. Check the entry conditions before preparing documents.";
        else why="Closes "+deadline(f)+". Check the provider’s submission process before the cut-off.";
        const detail:Evidence={type,current:f,previous:type==="change"?old:undefined,why,observed:at};
        const legacy=free.get(f.key);
        // Share the legacy receipt for the same window transition, without losing
        // corrections or merging different reminder offsets on different days.
        const coincide=legacy&&(type==="match"||legacy.state==="closing_soon"&&
          (type==="change"&&moved||type==="reminder"&&delta===7));
        const key=coincide?legacy.key:"alert:"+await digest(JSON.stringify(type==="reminder"?
          [type,f.key,f.close,f.at,delta]:[type,f.key,f.approved,f.checked,f.title,f.scope,f.close,f.at,f.details]));
        const title=(type==="match"?"New match":type==="change"?"Verified change":"Deadline reminder")+" · "+f.title;
        // If a change and reminder fall together, the change explains the new date.
        const prior=wanted.get(f.key);
        if(!prior||type==="change"||type==="reminder"&&prior.detail.type==="match")wanted.set(f.key,{key,title,detail,guard:rule});
      }
      if(next.length>180)throw Error("Narrow the alert scope");
      updates.push(db.prepare("UPDATE alert_rules SET baseline=?,checked_at=?,revision=revision+1 WHERE id=? AND owner_id=? AND revision=? AND enabled=1")
        .bind(JSON.stringify(next),at,rule.id,user.id,rule.revision));
    }
    const pending:D1PreparedStatement[]=[];
    for(const item of wanted.values()){
      const {key,title,detail,guard}=item;
      if(detail.type==="reminder"){
        const sameDay=await db.prepare("SELECT 1 FROM alert_details d JOIN funding_notifications n ON d.notification_id=n.id WHERE n.user_email=? AND n.created_at>=? AND json_extract(d.evidence,'$.current.key')=? AND json_extract(d.evidence,'$.current.close')=? AND json_extract(d.evidence,'$.current.at')=? AND json_extract(d.evidence,'$.type') IN ('change','match','funding')")
          .bind(user.email,new Date(today+"T00:00:00+02:00").toISOString(),detail.current.key,detail.current.close,detail.current.at).first();
        if(sameDay){stats.duplicates++;continue;}
      }
      const existing=await db.prepare("SELECT id FROM funding_notifications WHERE user_email=? AND event_key=?").bind(user.email,key).first();
      if(existing)stats.duplicates++;else stats.wouldCreate++;
      if(!dryRun)pending.push(...inserts(db,user.email,guard,key,title,detail));
    }
    if(dryRun)continue;
    // Persist receipts before advancing baselines. A retry after interruption is safe.
    for(let n=0;n<pending.length;n+=40){
      const result=await db.batch(pending.slice(n,n+40));
      stats.created+=result.reduce((total,x,i)=>total+(i%2===0?(x.meta.changes??0):0),0);
    }
    if(updates.length)await db.batch(updates);
  }
  return stats;
}
