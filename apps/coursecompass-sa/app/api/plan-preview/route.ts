import {workspace} from "@/lib/access/revisions";
import { getD1 } from "@/db/runtime";
import { isResponse, requireAdminApiUser, enforceAdminMutation } from "@/lib/admin-route";
import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { modes, type Mode } from "@/lib/access/policy";
import { previewCookie, previewKey } from "@/lib/access/preview";
import { digest, token } from "@/lib/applications/assisted/crypto";

export async function POST(request:Request){
  if(request.headers.get("origin")!==new URL(request.url).origin) return apiError(403,"PERMISSION_DENIED","Return to CourseCompass.");
  const parsed=await readJsonObject(request);
  if (!parsed.ok) return parsed.response;
  const mode=parsed.value.mode as string;
  const response=apiSuccess({ok:true});
  const flags="; Path=/; Secure; HttpOnly; SameSite=Strict";
  const raw=previewKey(request.headers);
  const db=getD1();
  if(mode==="exit"){
    if(raw) await db.prepare("DELETE FROM plan_previews WHERE digest=?").bind(await digest(raw)).run();
    response.headers.set("Set-Cookie",previewCookie+"="+flags+"; Max-Age=0");
    return response;
  }
  if(raw || !modes.includes(mode as Mode)) return apiError(400,"INVALID_MODE","Exit the current preview first.");
  const user=await requireAdminApiUser("plans.preview");
  if(isResponse(user))return user;
  const denied=enforceAdminMutation(request,user);
  if(denied)return denied;
  const pin=parsed.value.draft;
  if(pin!==undefined){
    const state=await workspace();
    if(!state.draft || state.draft.sequence!==pin) return apiError(409,"CONFLICT","Reload the latest draft.");
  }
  const secret=token(),hash=await digest(secret);
  await db.batch([
    db.prepare("DELETE FROM plan_previews WHERE expires_at<=? OR owner_id=?").bind(new Date().toISOString(),user.id),
    db.prepare("INSERT INTO plan_previews(digest,owner_id,mode,expires_at) VALUES (?,?,?,?)")
      .bind(hash,user.id,mode,new Date(Date.now()+15*60000).toISOString()),
    ...(pin===undefined?[]:[db.prepare("INSERT INTO plan_preview_pins(digest,revision) VALUES (?,?)").bind(hash,pin)]),
  ]);
  response.headers.set("Set-Cookie",previewCookie+"="+secret+flags);
  console.info("plan simulation started",mode);
  return response;
}
