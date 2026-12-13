import {apiError,apiSuccess} from "@/lib/api-response";
import {getApiAccountForRead} from "@/lib/server-auth";
import {requireFeatureAccess} from "@/lib/access/server";
import {selectOfferings} from "@/lib/catalogue/comparison-server";
import {getFundingRecords} from "@/lib/funding/server";
import {digest} from "@/lib/applications/assisted/crypto";
import type {Entry} from "@/lib/catalogue/report";

export async function GET(){
  try{
    const u=await getApiAccountForRead(false);
    if(!u)return apiError(401,"AUTH_REQUIRED","Sign in to review your comparison.");
    const denied=await requireFeatureAccess(u,"comparison_pack");
    if(denied)return denied;
    if(u.preview)return apiSuccess({simulation:true,entries:[]});
    const [rows,funds]=await Promise.all([selectOfferings(),getFundingRecords()]);
    if(rows.length<2||!funds.length)throw Error("Incomplete catalogue");
    const entries=rows.map(({offering:c}):Entry=>({
      id:c.id,name:c.name,campus:c.campus,programmeId:c.programmeId,institutionId:c.institutionId,
      institutionName:c.institutionName,studyField:c.studyField,intakeYear:c.intakeYear,fees:c.fees,
      checked:c.sources.find(s=>s.kind==="fees")?.checkedOn??null,
      refs:c.sources.filter(s=>s.accessMethod!=="unavailable"&&s.kind!=="historical").map(({kind,url,title,checkedOn})=>({kind,url,title,checkedOn}))
    })).sort((a,b)=>a.id.localeCompare(b.id));
    const date=new Date(Date.now()+7200000).toISOString().slice(0,10);
    return apiSuccess({entries,date,stamp:await digest(JSON.stringify([u.id,date,entries]))});
  }catch{return apiError(503,"COMPARISON_UNAVAILABLE","Course or funding comparisons are unavailable. Try again before downloading.");}
}
