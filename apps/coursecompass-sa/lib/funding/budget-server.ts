import {catalogueAccess} from "@/lib/access/catalogue";
import {getFeatureAccess} from "@/lib/access/policy";
import {getPublishedOfferings} from "@/lib/catalogue/server";
import {getFundingRecords} from "./server";
import {views,features,type View,type Course} from "./budget";

export async function availableViews(){
  const access=await catalogueAccess();
  return views.filter(view=>getFeatureAccess(access,features[view]).allowed);
}
export async function budgetAccess(view:View){
  const access=await catalogueAccess();
  const decision=getFeatureAccess(access,features[view]);
  if(!decision.allowed)return {access,decision,data:null};
  const [courses,funds]=await Promise.all([
    getPublishedOfferings().then(rows=>rows.map((c):Course=>({
      id:c.id,name:c.name,programmeId:c.programmeId,institutionId:c.institutionId,
      institutionName:c.institutionName,campus:c.campus,studyField:c.studyField,
      intakeYear:c.intakeYear,fees:c.fees,checked:c.sources.find(s=>s.kind==="fees")?.checkedOn??null
    }))).catch(()=>null),
    getFundingRecords().catch(()=>null)
  ]);
  return {access,decision,data:{views:await availableViews(),courses,funds,view,version:access.policy.version,simulation:access.simulation}};
}
export type BudgetData=NonNullable<Awaited<ReturnType<typeof budgetAccess>>["data"]>;
