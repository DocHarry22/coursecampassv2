import {getApiAccountForRead} from "@/lib/server-auth";
import {apiError,apiSuccess} from "@/lib/api-response";
import {requireFeatureAccess} from "@/lib/access/server";
import {checkPack,readiness} from "@/lib/applications/assisted/review";

export async function GET(request:Request){
  const q=new URL(request.url).searchParams,view=q.get("view");
  const id=view==="readiness"?"application_readiness_check":view==="pdf"?"editable_pdf_drafts":view==="pack"?"reusable_preparation_packs":null;
  if(!id)return apiError(404,"UNKNOWN_VIEW","Choose an application tool.");
  try{
    const u=await getApiAccountForRead(false);
    if(!u)return apiError(401,"AUTH_REQUIRED","Sign in to review your application.");
    const denied=await requireFeatureAccess(u,id);
    if(denied)return denied;
    if(u.preview)return apiSuccess({simulation:true,result:[],limited:false});
    if(view==="readiness")return apiSuccess(await readiness(u));
    const record=await checkPack(u,q.get("id")??"");
    if(!record)return apiError(404,"PACK_REVOKED","This pack is no longer available. Reload your snapshots.");
    if(record.reason)return apiError(409,"REVIEW_REQUIRED",record.reason);
    return apiSuccess(view==="pdf"?{values:record.values}:record);
  }catch{return apiError(503,"REVIEW_UNAVAILABLE","Could not check the current profile or guide. Try again.");}
}
