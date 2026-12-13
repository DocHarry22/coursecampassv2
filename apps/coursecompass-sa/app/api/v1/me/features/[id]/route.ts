import { getApiAccountForRead } from "@/lib/server-auth";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getFeatureAccess, isFeature } from "@/lib/access/policy";
import { decisionError, getUserEntitlements } from "@/lib/access/server";
export async function GET(_: Request, {params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!isFeature(id)) return apiError(404,"FEATURE_UNAVAILABLE","Unknown feature.");
  try{
    const a=await getUserEntitlements(await getApiAccountForRead());
    const decision=getFeatureAccess(a,id);
    const response=decisionError(decision)??apiSuccess({...decision,version:a.policy.version});
    response.headers.set("X-Plan-Revision",a.policy.version);
    return response;
  }catch{return apiError(503,"SERVICE_UNAVAILABLE","Unable to verify access. Try again.");}
}
