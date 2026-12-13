import {apiError,apiSuccess,readJsonObject} from "@/lib/api-response";
import {getApiAccountForRead,getApiUser} from "@/lib/server-auth";
import {requireFeatureAccess} from "@/lib/access/server";
import {getD1} from "@/db/runtime";
import {getPublishedOfferings} from "@/lib/catalogue/server";
import {MAX_PLANS,planInput,updatePlanInput,renamePlanInput,duplicatePlanInput,removePlanInput,type StoredPlan} from "@/lib/planning/model";
import {getStoredPlan,listStoredPlans,planChoices,withAvailability} from "@/lib/planning/store";

export const runtime="edge";
const unavailable=()=>apiError(503,"PLANS_UNAVAILABLE","We could not load or save your plans. Your entries remain on this page; try again.");
const conflict=()=>apiError(409,"VERSION_CONFLICT","This plan changed in another tab. Reload the saved plan before saving again.");
const missing=()=>apiError(404,"PLAN_NOT_FOUND","That plan was not found in your account.");
const limit=()=>apiError(409,"PLAN_LIMIT","You have 20 plans. Deliberately remove a plan before adding another.");
const invalid=()=>apiError(422,"INVALID_PLAN","Check the plan name, kind, one to four different published intakes and valid whole-percentage marks.");
const json=(value:unknown)=>value===null||value===undefined?null:JSON.stringify(value);
async function authorise(request?:Request){
  const account=request?await getApiUser():await getApiAccountForRead(false);
  if(request && account?.preview)return {response:apiError(403,"PREVIEW_READ_ONLY","Read-only preview. No plans were saved.")} as const;
  const denied=await requireFeatureAccess(account,"planning_scenarios");
  if(denied)return {response:denied} as const;
  if(!account)return {response:apiError(401,"AUTH_REQUIRED","Sign in to use your private plans.")} as const;
  if(request && (request.headers.get("origin")!==new URL(request.url).origin || request.headers.get("sec-fetch-site")==="cross-site"))
    return {response:apiError(403,"ORIGIN_MISMATCH","Save or remove a plan from CourseCompass.")} as const;
  return {account} as const;
}
async function selected(ids:string[]){
  const rows=await getPublishedOfferings();
  const choices=ids.flatMap(id=>rows.filter(row=>row.id===id));
  return {rows,choices};
}
export async function GET(){
  try{
    const auth=await authorise();if("response" in auth)return auth.response;
    const rows=await getPublishedOfferings();
    if(auth.account.preview){
      const demo:StoredPlan={id:"00000000-0000-4000-8000-000000000007",name:"Fictional backup plan",kind:"backup",revision:1,
        choices:planChoices(rows.slice(0,1)),baseline:null,scenario:null,createdAt:"2026-12-13T00:00:00Z",updatedAt:"2026-12-13T00:00:00Z"};
      return apiSuccess({plans:rows.length?[withAvailability(demo,rows)]:[],preview:true,limit:MAX_PLANS});
    }
    return apiSuccess({plans:(await listStoredPlans(auth.account.id)).map(plan=>withAvailability(plan,rows)),preview:false,limit:MAX_PLANS});
  }catch{return unavailable();}
}
export async function POST(request:Request){
  try{
    const auth=await authorise(request);if("response" in auth)return auth.response;
    const body=await readJsonObject(request);if(!body.ok)return body.response;
    const db=getD1(),owner=auth.account.id,id=crypto.randomUUID(),now=new Date().toISOString();
    if("duplicateId" in body.value){
      const parsed=duplicatePlanInput.safeParse(body.value);if(!parsed.success)return invalid();
      const input=parsed.data,source=await getStoredPlan(owner,input.duplicateId);
      if(!source)return missing();if(source.revision!==input.expectedRevision)return conflict();
      const catalogue=await getPublishedOfferings();
      // The SELECT checks source ownership, revision and quota in the same write.
      const result=await db.prepare(`INSERT INTO planning_scenarios
        (id,owner_id,name,kind,revision,choices_json,baseline_json,scenario_json,created_at,updated_at)
        SELECT ?,owner_id,?,kind,1,choices_json,baseline_json,scenario_json,?,? FROM planning_scenarios
        WHERE id=? AND owner_id=? AND revision=? AND (SELECT COUNT(*) FROM planning_scenarios WHERE owner_id=?)<?`)
        .bind(id,input.name,now,now,input.duplicateId,owner,input.expectedRevision,owner,MAX_PLANS).run();
      if(result.meta.changes!==1){const latest=await getStoredPlan(owner,input.duplicateId);return !latest?missing():latest.revision!==input.expectedRevision?conflict():limit();}
      const copy:StoredPlan={...source,id,name:input.name,revision:1,createdAt:now,updatedAt:now};
      // A copy retains unavailable choices visibly; it never substitutes another programme.
      return apiSuccess({plan:withAvailability(copy,catalogue)},201);
    }
    const parsed=planInput.safeParse(body.value);if(!parsed.success)return invalid();
    const input=parsed.data,{rows,choices}=await selected(input.offeringIds);
    if(choices.length!==input.offeringIds.length)return apiError(409,"OFFERING_CHANGED","An intake is no longer published. Choose a replacement before saving.");
    const snapshot=planChoices(choices);
    const result=await db.prepare(`INSERT INTO planning_scenarios
      (id,owner_id,name,kind,revision,choices_json,baseline_json,scenario_json,created_at,updated_at)
      SELECT ?,?,?,?,1,?,?,?,?,? WHERE (SELECT COUNT(*) FROM planning_scenarios WHERE owner_id=?)<?`)
      .bind(id,owner,input.name,input.kind,JSON.stringify(snapshot),json(input.baseline),json(input.scenario),now,now,owner,MAX_PLANS).run();
    if(result.meta.changes!==1)return limit();
    const plan:StoredPlan={id,name:input.name,kind:input.kind,revision:1,choices:snapshot,baseline:input.baseline??null,
      scenario:input.scenario??null,createdAt:now,updatedAt:now};
    return apiSuccess({plan:withAvailability(plan,rows)},201);
  }catch{return unavailable();}
}
export async function PUT(request:Request){
  try{
    const auth=await authorise(request);if("response" in auth)return auth.response;
    const body=await readJsonObject(request);if(!body.ok)return body.response;
    const parsed=updatePlanInput.safeParse(body.value);if(!parsed.success)return invalid();
    const input=parsed.data,owner=auth.account.id,old=await getStoredPlan(owner,input.id);
    if(!old)return missing();if(old.revision!==input.expectedRevision)return conflict();
    const {rows,choices}=await selected(input.offeringIds);
    if(choices.length!==input.offeringIds.length)return apiError(409,"OFFERING_CHANGED","An intake is no longer published. Remove or replace it before saving this plan.");
    const now=new Date().toISOString(),snapshot=planChoices(choices);
    const result=await getD1().prepare(`UPDATE planning_scenarios SET name=?,kind=?,choices_json=?,baseline_json=?,scenario_json=?,revision=revision+1,updated_at=?
      WHERE id=? AND owner_id=? AND revision=?`).bind(input.name,input.kind,JSON.stringify(snapshot),json(input.baseline),json(input.scenario),now,input.id,owner,input.expectedRevision).run();
    if(result.meta.changes!==1)return conflict();
    const plan:StoredPlan={...old,name:input.name,kind:input.kind,choices:snapshot,baseline:input.baseline??null,scenario:input.scenario??null,
      revision:input.expectedRevision+1,updatedAt:now};
    return apiSuccess({plan:withAvailability(plan,rows)});
  }catch{return unavailable();}
}
export async function PATCH(request:Request){
  try{
    const auth=await authorise(request);if("response" in auth)return auth.response;
    const body=await readJsonObject(request);if(!body.ok)return body.response;
    const parsed=renamePlanInput.safeParse(body.value);if(!parsed.success)return invalid();
    const {id,name,expectedRevision}=parsed.data,owner=auth.account.id,old=await getStoredPlan(owner,id);
    if(!old)return missing();if(old.revision!==expectedRevision)return conflict();
    const catalogue=await getPublishedOfferings();
    const now=new Date().toISOString();
    const result=await getD1().prepare("UPDATE planning_scenarios SET name=?,revision=revision+1,updated_at=? WHERE id=? AND owner_id=? AND revision=?")
      .bind(name,now,id,owner,expectedRevision).run();
    if(result.meta.changes!==1)return conflict();
    return apiSuccess({plan:withAvailability({...old,name,revision:expectedRevision+1,updatedAt:now},catalogue)});
  }catch{return unavailable();}
}
export async function DELETE(request:Request){
  try{
    const auth=await authorise(request);if("response" in auth)return auth.response;
    const body=await readJsonObject(request);if(!body.ok)return body.response;
    if(body.value.confirm!=="REMOVE PLAN")return apiError(422,"CONFIRMATION_REQUIRED","Confirm that you want to remove this plan.");
    const parsed=removePlanInput.safeParse(body.value);if(!parsed.success)return invalid();
    const {id,expectedRevision}=parsed.data,owner=auth.account.id,old=await getStoredPlan(owner,id);
    if(!old)return missing();if(old.revision!==expectedRevision)return conflict();
    const result=await getD1().prepare("DELETE FROM planning_scenarios WHERE id=? AND owner_id=? AND revision=?").bind(id,owner,expectedRevision).run();
    if(result.meta.changes!==1)return conflict();
    return apiSuccess({deleted:true});
  }catch{return unavailable();}
}
