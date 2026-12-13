import {budgetAccess} from "@/lib/funding/budget-server";
import {views,type View} from "@/lib/funding/budget";
import {decisionError} from "@/lib/access/server";
import {apiError,apiSuccess} from "@/lib/api-response";

// Local calculations never post prices, award letters or residence details.
export async function GET(_:Request,{params}:{params:Promise<{kind:string}>}){
  const kind=(await params).kind as View;
  if(!views.includes(kind))return apiError(404,"FEATURE_UNAVAILABLE","Unknown budget view.");
  try{
    const {data,decision}=await budgetAccess(kind);
    const response=decisionError(decision)??apiSuccess(data);
    response.headers.set("Cache-Control","private, no-store");
    return response;
  }catch{return apiError(503,"SERVICE_UNAVAILABLE","Please check access again.");}
}
