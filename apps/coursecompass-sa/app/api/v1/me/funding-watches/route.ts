import { requireFeatureAccess } from "@/lib/access/server";
import { getFundingRecords } from "@/lib/funding/server";
import { supportedWatches } from "@/lib/deadlines/server";
import { z } from "zod";
import { getD1 } from "@/db/runtime";
import { apiSuccess,apiError,readJsonObject,isUniqueConflict } from "@/lib/api-response";
import { getApiUser } from "@/lib/server-auth";

const option=z.string().max(80).optional();
const filters=z.object({
  q:z.string().max(120).optional(),type:option,institution:option,coverage:option,field:option,
  fundingId:z.string().min(1).max(180).optional(),origin:option,group:z.string().max(150).optional(),
  windowId:z.string().min(1).max(180).optional(),includeUnknown:z.enum(["true","false"]).optional(),
}).strict().refine(f=>!f.windowId || !!(f.fundingId && f.group));

export async function GET(){
  const u=await getApiUser();
  if(!u)return apiError(401,"AUTHENTICATION_REQUIRED","Sign in to view funding alerts.");
  try{
    const r=await getD1().prepare("SELECT * FROM funding_watches WHERE user_email=? ORDER BY created_at DESC").bind(u.email).all();
    return apiSuccess(r.results);
  }catch{return apiError(503,"WATCH_UNAVAILABLE","Funding alerts are temporarily unavailable.");}
}

export async function POST(request:Request){
  const u=await getApiUser();
  if(!u)return apiError(401,"AUTHENTICATION_REQUIRED","Sign in to subscribe to in-app funding alerts.");
  const denial=await requireFeatureAccess(u,"funding_watch");
  if(denial) return denial;
  const b=await readJsonObject(request);
  if(!b.ok)return b.response;
  const f=filters.safeParse(b.value.filters);
  if(!f.success)return apiError(422,"INVALID_FILTERS","Choose valid funding alert filters.");
  const canonical=Object.fromEntries(Object.entries(f.data).filter(([,v])=>v).sort(([a],[b])=>a.localeCompare(b)));
  try{
    const db=getD1();
    // Keep general search watches. An individual route must still be supported at opt-in.
    if (f.data.fundingId) {
      const now=new Date();
      const allowed=await supportedWatches(await getFundingRecords(db,now),db,now);
      if (!allowed.some(w=>w.fundingId===f.data.fundingId && (!f.data.group || w.group===f.data.group)
        && (!f.data.windowId || w.windowId===f.data.windowId)))
        return apiError(422,"UNSUPPORTED_WINDOW","This route has no current supported funding window. Check the provider.");
    }
    const n=await db.prepare("SELECT COUNT(*) AS n FROM funding_watches WHERE user_email=?").bind(u.email).first<{n:number}>();
    if((n?.n??0)>=10)return apiError(422,"WATCH_LIMIT","You can save up to ten funding alerts.");
    await db.prepare("INSERT INTO funding_watches(id,user_email,filters_json,created_at) VALUES(?,?,?,?)")
      .bind(crypto.randomUUID(),u.email,JSON.stringify(canonical),new Date().toISOString()).run();
    return apiSuccess({subscribed:true,channel:"in_app"},201);
  }catch(e){
    return isUniqueConflict(e)?apiError(409,"WATCH_EXISTS","You already follow these funding filters.")
      :apiError(503,"WATCH_UNAVAILABLE","Your alert could not be saved.");
  }
}

export async function DELETE(request:Request){
  const u=await getApiUser();
  if(!u)return apiError(401,"AUTHENTICATION_REQUIRED","Sign in to remove an alert.");
  const b=await readJsonObject(request);
  if(!b.ok)return b.response;
  const r=await getD1().prepare("DELETE FROM funding_watches WHERE id=? AND user_email=?")
    .bind(String(b.value.id??""),u.email).run();
  return r.meta.changes?apiSuccess({deleted:true}):apiError(404,"WATCH_NOT_FOUND","That alert was not found.");
}
