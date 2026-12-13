import {apiError,apiSuccess} from "@/lib/api-response";
import {getApiAccountForRead} from "@/lib/server-auth";
import {requireFeatureAccess} from "@/lib/access/server";
import {scenarioId} from "@/lib/catalogue/scenario-tools";
import {selectOfferings} from "@/lib/catalogue/comparison-server";
import {getD1,parseJson} from "@/db/runtime";
import {isSubjectMarks,validateSubjectMarks} from "@/lib/coursecompass";

// Protected, read-only inputs. Hypothetical marks stay in the page until a
// learner deliberately saves a private plan through the separate write API.
export async function GET(request:Request,{params}:{params:Promise<{kind:string}>}){
  const id=scenarioId((await params).kind);
  if(!id)return apiError(404,"UNKNOWN_TOOL","Choose a scenario tool.");
  try{
    const account=await getApiAccountForRead(false);
    const denied=await requireFeatureAccess(account,id);
    if(denied)return denied;
    if(!account)return apiError(401,"AUTH_REQUIRED","Please sign in again.");
    const query=new URL(request.url).searchParams;
    if(query.size===1&&query.get("profiles")==="1"){
      const blocked=await requireFeatureAccess(account,"academic_profile");
      if(blocked)return blocked;
      if(account.preview)return apiSuccess({profiles:[]});
      const {results}=await getD1().prepare("SELECT label, subjects_json FROM academic_profiles WHERE user_email=? AND archived_at IS NULL ORDER BY updated_at DESC,id LIMIT 20")
        .bind(account.email).all<{label:string;subjects_json:string}>();
      return apiSuccess({profiles:results.flatMap(row=>{
        const subjects=parseJson<unknown>(row.subjects_json,null);
        return isSubjectMarks(subjects)&&!validateSubjectMarks(subjects).length?[{label:row.label,subjects}]:[];
      })});
    }
    const ids=query.getAll("offer");
    if(query.size!==ids.length||ids.length>4||new Set(ids).size!==ids.length||ids.some(v=>!v.trim()||v.length>150))
      return apiError(422,"INVALID_SELECTION","Choose up to four different published intakes. Keep personal marks out of the URL.");
    const selected=await selectOfferings(ids.length?ids:undefined);
    if(ids.length&&selected.length!==ids.length)return apiError(409,"OFFERING_CHANGED","A selected intake is no longer published. Refresh the catalogue and review your choices.");
    return apiSuccess({selected});
  }catch{return apiError(503,"SCENARIO_UNAVAILABLE","We could not load the catalogue or verify access. Retry shortly.");}
}
