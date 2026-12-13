import {z} from "zod";
import {apiError,apiSuccess,readJsonObject} from "@/lib/api-response";
import {getApiAccountForRead} from "@/lib/server-auth";
import {getUserEntitlements,decisionError} from "@/lib/access/server";
import {getFeatureAccess} from "@/lib/access/policy";
import {calendarFile} from "@/lib/calendar/ics";
import {eventStamp,modes,type Mode} from "@/lib/calendar/model";
import {accountTag,savePlan,snapshot} from "@/lib/calendar/server";

const key=z.string().min(1).max(360),version=z.number().int().nonnegative();
const selection=z.strictObject({key,stamp:z.string().max(160)});
const action=z.discriminatedUnion("action",[
  z.strictObject({action:z.literal("task"),version,id:z.uuid().optional(),title:z.string().trim().min(1).max(140),
    note:z.string().trim().max(600),priority:z.enum(["High","Normal","Low"]),due:z.iso.date(),link:z.string().max(360),follow:z.union([z.literal(""),z.iso.date()]).optional()}),
  z.strictObject({action:z.literal("done"),version,id:z.uuid(),done:z.boolean()}),
  z.strictObject({action:z.literal("pin"),version,...selection.shape}),
  z.strictObject({action:z.literal("unpin"),version,key}),
  z.strictObject({action:z.literal("check"),version,key,done:z.boolean()}),
  z.strictObject({action:z.literal("export"),selected:z.array(selection).min(1).max(100)}),
]);
type Context={params:Promise<{view:string}>};
const conflict=()=>apiError(409,"OUTDATED","The plan or provider details changed. Reload before continuing.");
async function handle(request:Request,{params}:Context){
  const view=(await params).view as Mode;
  if(!Object.hasOwn(modes,view))return apiError(404,"FEATURE_UNAVAILABLE","Unknown calendar view.");
  try{
    const user=await getApiAccountForRead();
    const access=await getUserEntitlements(user);
    const denied=decisionError(getFeatureAccess(access,modes[view]));
    if(denied)return denied;
    if(!user)return apiError(401,"AUTH_REQUIRED","Sign in to view your plan.");
    const writing=request.method==="POST";
    const expected=request.headers.get("x-calendar-owner");
    if((writing||expected!==null)&&expected!==await accountTag(user.id))
      return apiError(409,"ACCOUNT_CHANGED","Your account changed. Reopen this page.");
    if(writing&&(user.preview||request.headers.get("origin")!==new URL(request.url).origin))
      return apiError(403,"NOT_PERMITTED","Open your own plan to make changes.");
    const canTimeline=getFeatureAccess(access,modes.timeline).allowed;
    const now=new Date();
    const {data,plan}=await snapshot(user,view,canTimeline,now);
    if(!writing)return apiSuccess(data);
    const body=await readJsonObject(request);if(!body.ok)return body.response;
    const parsed=action.safeParse(body.value);
    if(!parsed.success)return apiError(422,"INVALID_ACTION","Check the required fields and dates.");
    const a=parsed.data;
    const wrongView=()=>apiError(403,"PERMISSION_DENIED","Use the appropriate tool for this action.");
    if(a.action==="export"){
      if(view!=="export")return wrongView();
      const chosen=[];
      for(const pick of a.selected){
        const event=data.events.find(e=>e.key===pick.key);
        if(!event||eventStamp(event)!==pick.stamp)return conflict();
        chosen.push(event);
      }
      return new Response(await calendarFile(chosen,now),{headers:{"Content-Type":"text/calendar; charset=utf-8","Content-Disposition":'attachment; filename="coursecompass-dates.ics"',"Cache-Control":"private, no-store"}});
    }
    if(a.version!==data.version)return conflict();
    const invalid=()=>apiError(422,"UNSUPPORTED","Check this date, task or provider requirement.");
    if(a.action==="pin"||a.action==="unpin"){
      if(view!=="agenda")return wrongView();
      const existing=plan.pins.find(e=>e.key===a.key);
      plan.pins=plan.pins.filter(e=>e.key!==a.key);
      if(a.action==="pin"){
        const e=data.events.find(e=>e.key===a.key);
        if(!e||eventStamp(e)!==a.stamp)return conflict();
        if(plan.pins.length>=100)return invalid();
        plan.pins.push(e);
      }else if(!existing)return invalid();
    }else if(a.action==="check"){
      if(view!=="checklists")return wrongView();
      if(!data.groups.some(g=>g.items.some(i=>i.key===a.key)))return conflict();
      if(a.done)plan.checks[a.key]=true;else delete plan.checks[a.key];
    }else{
      if(!["tasks","timeline","agenda"].includes(view)||!getFeatureAccess(access,modes.tasks).allowed)return wrongView();
      const prior=plan.tasks.find(t=>t.id===a.id);
      if(a.action==="done"){
        if(!prior)return invalid();
        prior.done=a.done;
      }else{
        if(a.follow!==undefined&&(view!=="timeline"||!canTimeline))return wrongView();
        if(a.id&&!prior||!prior&&plan.tasks.length>=200)return invalid();
        if(a.link&&a.link!==prior?.link&&!data.records.some(r=>r.id===a.link)&&!data.events.some(e=>e.key===a.link))return invalid();
        const task={id:prior?.id??crypto.randomUUID(),done:prior?.done??false,title:a.title,note:a.note,priority:a.priority,due:a.due,follow:a.follow??prior?.follow??"",link:a.link};
        if(prior)Object.assign(prior,task);else plan.tasks.push(task);
      }
    }
    if(!await savePlan(user.id,data.version,plan))return conflict();
    return apiSuccess({saved:true,version:data.version+1});
  }catch{
    return apiError(503,"PLAN_UNAVAILABLE","Unable to load or save this plan. Retry or use the free tracker.");
  }
}
export {handle as GET,handle as POST};
