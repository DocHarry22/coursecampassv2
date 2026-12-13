import {apiError,apiSuccess} from "@/lib/api-response";
import {getApiAccountForRead} from "@/lib/server-auth";
import {requireFeatureAccess} from "@/lib/access/server";
import {comparisonId,maxChoices} from "@/lib/catalogue/comparison";
import {selectOfferings} from "@/lib/catalogue/comparison-server";
import {getD1,parseJson} from "@/db/runtime";
import {isSubjectMarks,validateSubjectMarks} from "@/lib/coursecompass";

// Read-only. Only public offering IDs cross the wire during comparison.
export async function GET(request:Request,{params}:{params:Promise<{kind:string}>}){
  const id=comparisonId((await params).kind);
  if(!id)return apiError(404,"UNKNOWN_TOOL","Choose a comparison tool.");
  try{
    const account=await getApiAccountForRead(false);
    const denied=await requireFeatureAccess(account,id);
    if(denied)return denied;
    if(!account)return apiError(401,"AUTH_REQUIRED","Please sign in again.");
    const query=new URL(request.url).searchParams;
    if(id==="course_comparison" && query.size===1 && query.get("profiles")==="1"){
      const blocked=await requireFeatureAccess(account,"academic_profile");
      if(blocked)return blocked;
      if(account.preview) return apiSuccess({profiles:[]});
      const {results}=await getD1().prepare("SELECT label, subjects_json FROM academic_profiles WHERE user_email=? AND archived_at IS NULL ORDER BY updated_at DESC,id LIMIT 20")
        .bind(account.email).all<{label:string;subjects_json:string}>();
      return apiSuccess({profiles:results.flatMap(r=>{
        const subjects=parseJson<unknown>(r.subjects_json,null);
        return isSubjectMarks(subjects) && !validateSubjectMarks(subjects).length?[{label:r.label,subjects}]:[];
      })});
    }
    const ids=query.getAll("offer");
    if(query.size!==ids.length || ids.length<2 || ids.length>maxChoices || new Set(ids).size!==ids.length ||
      ids.some(value=>!value.trim() || value.length>150))
      return apiError(422,"INVALID_SELECTION","Choose two to four different published intakes.");
    const selected=await selectOfferings(ids);
    if(selected.length!==ids.length)return apiError(409,"OFFERING_CHANGED","An intake is no longer published. Refresh the list and choose another.");
    return apiSuccess({selected});
  } catch {return apiError(503,"COMPARE_UNAVAILABLE","We could not check the catalogue or your access. Try again.");}
}
