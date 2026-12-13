import {z} from "zod";
import {getD1} from "@/db/runtime";
import {getApiAccountForRead} from "@/lib/server-auth";
import {apiError,apiSuccess,isUniqueConflict,readJsonObject} from "@/lib/api-response";
import {decisionError,getUserEntitlements} from "@/lib/access/server";
import {getFeatureAccess} from "@/lib/access/policy";
import {catalogue,relevant,tracked} from "@/lib/alerts/catalogue";
import {views,offsets,type View,type Kind,type Selector} from "@/lib/alerts/model";
import {rules,snapshot,tag} from "@/lib/alerts/store";

const id=z.string().min(1).max(180),hour=z.number().int().min(0).max(23);
const bodySchema=z.discriminatedUnion("action",[
  z.strictObject({action:z.literal("searches"),category:z.enum(["all","funding","course","tvet","residence"]),q:z.string().trim().max(90)}),
  z.strictObject({action:z.literal("shortlist")}),
  z.strictObject({action:z.literal("reminders"),target:id,offset:z.number().int().refine(n=>offsets.includes(n))}),
  z.strictObject({action:z.literal("hours"),start:hour,end:hour}),
  z.strictObject({action:z.enum(["pause","resume","remove"]),id,free:z.boolean(),revision:z.number().int().optional()}),
  z.strictObject({action:z.enum(["read","dismiss"]),id}),
]);
type Context={params:Promise<{view:string}>};
async function handle(request:Request,{params}:Context){
  const view=(await params).view as View;
  if(!Object.hasOwn(views,view))return apiError(404,"UNSUPPORTED","Unknown alerts view.");
  try{
    const user=await getApiAccountForRead();
    const access=await getUserEntitlements(user);
    const denial=decisionError(getFeatureAccess(access,views[view]));
    if(denial)return denial;
    if(!user)return apiError(401,"AUTH_REQUIRED","Sign in to manage alerts.");
    const expected=request.headers.get("x-alert-owner");
    const write=request.method==="POST";
    if((write||expected!==null)&&expected!==await tag(user.id))return apiError(409,"ACCOUNT_CHANGED","Your account changed. Reopen alerts.");
    const allowed=(v:View)=>getFeatureAccess(access,views[v]).allowed;
    const now=new Date(),db=getD1();
    if(!write)return apiSuccess(await snapshot(user,now,allowed("reminders"),allowed("shortlist")));
    const denied=()=>apiError(403,"NOT_PERMITTED","Use an eligible account and the corresponding alerts view.");
    if(user.preview||request.headers.get("origin")!==new URL(request.url).origin)return denied();
    const body=await readJsonObject(request);
    if(!body.ok)return body.response;
    const parsed=bodySchema.safeParse(body.value);
    const invalid=()=>apiError(422,"INVALID_SETTINGS","Choose a supported search, offset or current verified closing date.");
    if(!parsed.success)return invalid();
    const a=parsed.data;
    const conflict=()=>apiError(409,"OUTDATED","This setting changed. Reload and try again.");
    const saved=(changes:number|undefined)=>changes?apiSuccess({saved:true}):conflict();
    if(a.action==="hours"){
      if(view!=="inbox")return denied();
      await db.prepare("INSERT INTO alert_hours(owner_id,start_hour,end_hour) VALUES(?,?,?) ON CONFLICT(owner_id) DO UPDATE SET start_hour=excluded.start_hour,end_hour=excluded.end_hour").bind(user.id,a.start,a.end).run();
      return apiSuccess({saved:true});
    }
    if(a.action==="read"||a.action==="dismiss"){
      const cmd=a.action==="read"?db.prepare("UPDATE funding_notifications SET read_at=? WHERE id=? AND user_email=?"):
        db.prepare("INSERT INTO alert_details(dismissed_at,notification_id,evidence) SELECT ?,id,'null' FROM funding_notifications WHERE id=? AND user_email=? ON CONFLICT(notification_id) DO UPDATE SET dismissed_at=excluded.dismissed_at");
      return saved((await cmd.bind(now.toISOString(),a.id,user.email).run()).meta.changes);
    }
    if("free" in a){
      if(a.free){
        if(view!=="inbox")return denied();
        const sql=a.action==="remove"?"DELETE FROM funding_watches":"UPDATE funding_watches SET enabled="+(a.action==="resume"?1:0);
        return saved((await db.prepare(sql+" WHERE id=? AND user_email=?").bind(a.id,user.email).run()).meta.changes);
      }
      const rule=(await rules(db,user.id)).find(r=>r.id===a.id);
      if(!rule||a.revision!==rule.revision)return conflict();
      // Pausing and deleting remain available from the Free inbox after a downgrade.
      if(a.action!=="resume"){
        const sql=a.action==="remove"?"DELETE FROM alert_rules":"UPDATE alert_rules SET enabled=0,revision=revision+1";
        return saved((await db.prepare(sql+" WHERE id=? AND owner_id=? AND revision=?").bind(a.id,user.id,a.revision).run()).meta.changes);
      }
      if(rule.enabled||!allowed(rule.kind))return denied();
      const inputs=await catalogue(db,now,true);
      const fresh=relevant(inputs,await tracked(db,user),rule.kind,rule.selector);
      if(rule.kind==="reminders"&&!fresh[0]?.close||fresh.length>180)return invalid();
      return saved((await db.prepare("UPDATE alert_rules SET baseline=?,enabled=1,checked_at=NULL,revision=revision+1 WHERE id=? AND owner_id=? AND revision=?")
        .bind(JSON.stringify(fresh),a.id,user.id,rule.revision).run()).meta.changes);
    }
    if(!("id" in a)){
      const kind:Kind=a.action;
      if(view!==kind||!allowed(kind))return denied();
      const selector:Selector=a.action==="searches"?{category:a.category,q:a.q.toLowerCase().replace(/\s+/g," ")}:
        a.action==="reminders"?{target:a.target,offset:a.offset}:{};
      if(kind==="searches"&&!selector.q&&selector.category==="all")return invalid();
      const initial=relevant(await catalogue(db,now,true),await tracked(db,user),kind,selector);
      if(kind==="reminders"&&!initial[0]?.close||initial.length>180)return invalid();
      const result=await db.prepare("INSERT INTO alert_rules(id,owner_id,kind,selector,baseline,created_at) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM alert_rules WHERE owner_id=?)<20")
        .bind(crypto.randomUUID(),user.id,kind,JSON.stringify(selector),JSON.stringify(initial),now.toISOString(),user.id).run();
      if(!result.meta.changes)return apiError(422,"RULE_LIMIT","Remove one of your 20 alert rules before adding another.");
      return apiSuccess({subscribed:true,matched:initial.length},201);
    }
    return invalid();
  }catch(e){
    return isUniqueConflict(e)?apiError(409,"DUPLICATE","This subscription already exists. Check paused alerts too."):
      apiError(503,"ALERTS_UNAVAILABLE","Alerts are temporarily unavailable. Reload and try again.");
  }
}
export {handle as GET,handle as POST};
