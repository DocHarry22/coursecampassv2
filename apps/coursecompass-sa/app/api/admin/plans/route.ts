import {z} from "zod";
import {apiError,apiSuccess,readJsonObject} from "@/lib/api-response";
import {requireAdminApiUser,isResponse,enforceAdminMutation} from "@/lib/admin-route";
import {commitPolicy,Conflict,workspace} from "@/lib/access/revisions";
import {InvalidPolicy} from "@/lib/access/registry";

const head=z.number().int().nonnegative(), reason=z.string().trim().min(5).max(360);
const command=z.discriminatedUnion("action",[
  z.strictObject({action:z.literal("draft"),head,rules:z.record(z.string(),z.unknown()),reason}),
  z.strictObject({action:z.literal("discard"),head,reason}),
  z.strictObject({action:z.literal("publish"),head,source:head,reason}),
  z.strictObject({action:z.literal("restore"),head,source:head,reason}),
]);
const permissions={draft:"plans.edit",discard:"plans.edit",publish:"plans.publish",restore:"plans.restore"} as const;
const unavailable=()=>apiError(503,"POLICY_UNAVAILABLE","Cannot confirm the revision. Reload to check the saved version before retrying.");
export async function GET(){
  try{
    const user=await requireAdminApiUser("plans.view");
    return isResponse(user)?user:apiSuccess(await workspace());
  }catch{return unavailable();}
}
export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin)return apiError(403,"ORIGIN","Return to CourseCompass.");
  try{
    const body=await readJsonObject(request);
    if(!body.ok)return body.response;
    const parsed=command.safeParse(body.value);
    if(!parsed.success)return apiError(422,"INVALID_COMMAND","Check the revision and enter a reason of 5 to 360 characters.");
    const user=await requireAdminApiUser(permissions[parsed.data.action]);
    if(isResponse(user))return user;
    const denied=enforceAdminMutation(request,user);
    if(denied)return denied;
    return apiSuccess(await commitPolicy(parsed.data,user.email));
  }catch(e){
    if(e instanceof Conflict)return apiError(409,"STALE_REVISION","Another editor has saved changes. Compare the latest revision before starting again.");
    if(e instanceof InvalidPolicy)return apiError(422,"INVALID_POLICY",e.message);
    return unavailable();
  }
}

