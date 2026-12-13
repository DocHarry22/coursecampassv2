import {apiError,apiSuccess,readJsonObject} from "@/lib/api-response";
import {getApiAccountForRead} from "@/lib/server-auth";
import {requireFeatureAccess} from "@/lib/access/server";
import {getD1} from "@/db/runtime";
import {command,screens,type Screen} from "@/lib/sharing/model";
import {approve,accountTag,management,newCode,permission,planList,prepare,received} from "@/lib/sharing/server";

type Context={params:Promise<{screen:string}>};
const bad=()=>apiError(422,"INVALID_SELECTION","Check your selections, code and consent.");
const unavailable=()=>apiError(503,"SHARING_UNAVAILABLE","We couldn’t verify sharing. Reload to check the current state before trying again.");
const stale=()=>apiError(409,"STALE_PREVIEW","This preview is out of date. Reload the plan and review it again.");
async function handle(request:Request,{params}:Context){
  try{
    const screen=(await params).screen as Screen;
    if(!screens.includes(screen))return apiError(404,"UNKNOWN_VIEW","Choose a sharing tool.");
    const u=await getApiAccountForRead(false);
    if(!u)return apiError(401,"AUTH_REQUIRED","Sign in to use your own account.");
    const denied=await requireFeatureAccess(u,screen==="create"?"shared_study_plan":"account_data_controls");
    if(denied)return denied;
    if(u.preview)return request.method==="GET"?apiSuccess({simulation:true}):apiError(403,"PREVIEW_READ_ONLY","This preview is read-only.");
    const account=await accountTag(u.id),now=new Date();
    if(request.method==="GET"){
      const data=screen==="create"?{plans:await planList(u.id),allowed:!!await permission(u.id,now)}:
        screen==="manage"?{owned:await management(u.id,now)}:await received(u.id,now);
      return apiSuccess({account,now:now.toISOString(),...data});
    }
    if(request.headers.get("origin")!==new URL(request.url).origin||request.headers.get("sec-fetch-site")==="cross-site")
      return apiError(403,"ORIGIN_MISMATCH","Open sharing inside CourseCompass.");
    const body=await readJsonObject(request);
    if(!body.ok)return body.response;
    const parsed=command.safeParse(body.value);
    if(!parsed.success)return bad();
    const c=parsed.data;
    if(c.account!==account)return stale();
    if(screen==="review"&&c.action==="code")return apiSuccess(await newCode(u.id,now),201);
    if(screen==="review"&&c.action==="cancel"){
      await getD1().prepare("DELETE FROM study_review_codes WHERE recipient_id=?").bind(u.id).run();
      return apiSuccess({cancelled:true});
    }
    if(screen==="manage"&&c.action==="revoke"){
      const result=await getD1().prepare("UPDATE study_shares SET revoked_at=coalesce(revoked_at,?) WHERE owner_id=? AND id=?")
        .bind(now.toISOString(),u.id,c.id).run();
      return result.meta.changes?apiSuccess({revoked:true}):apiError(404,"NOT_FOUND","Share not found.");
    }
    if(screen==="create"&&c.action==="preview"){
      const preview=await prepare(u.id,c,now);
      if(!preview)return stale();
      return apiSuccess({snapshot:preview.snapshot,proof:preview.proof});
    }
    if(screen==="create"&&c.action==="approve"){
      const state=await approve(u.id,c,now);
      if(state==="stale")return stale();
      if(state==="unavailable")return apiError(409,"REVIEW_UNAVAILABLE","Check the other person’s code or the limit of ten active shares per account. Use a fresh code.");
      return apiSuccess({created:true},201);
    }
    return bad();
  }catch{return unavailable();}
}
export {handle as GET,handle as POST};
