import { z } from "zod";
import { getD1, parseJson } from "@/db/runtime";
import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { getApiUser, writeAuditLog } from "@/lib/server-auth";
import { selectionSchema, guidedStates, profileIssues, type GuidedRecord } from "@/lib/applications/model";
import { getApplicationProfile } from "@/lib/applications/profile-store";
import { resolveGuidedTarget } from "@/lib/applications/targets";
export const runtime = "edge";
const command = selectionSchema.extend({ action: z.enum(["prepare", "open", "update"]), checklist: z.array(z.string().max(500)).max(50).default([]), state: z.enum(guidedStates).optional(), reference: z.string().trim().max(120).default(""), acknowledged: z.boolean().default(false) });
type Row = {id:string;target_type:GuidedRecord["type"];target_id:string;window_id:string;cycle:string;title:string;provider:string;state:GuidedRecord["state"];checklist_json:string;reference:string;opened_at:string|null;reported_submitted_at:string|null;updated_at:string};
const view = (r: Row): GuidedRecord => ({ id:r.id,type:r.target_type,targetId:r.target_id,windowId:r.window_id,cycle:r.cycle,title:r.title,provider:r.provider,state:r.state,checklist:parseJson(r.checklist_json,[]),reference:r.reference,openedAt:r.opened_at,reportedSubmittedAt:r.reported_submitted_at,updatedAt:r.updated_at });
export async function GET() {
  const u = await getApiUser(); if (!u) return apiError(401,"AUTHENTICATION_REQUIRED","Sign in to view your application preparation.");
  try { const rows = await getD1().prepare("SELECT * FROM guided_application_records WHERE owner_id=? ORDER BY updated_at DESC LIMIT 200").bind(u.id).all<Row>(); return apiSuccess(rows.results.map(view)); }
  catch { return apiError(503,"TRACKER_UNAVAILABLE","Your guided applications are temporarily unavailable."); }
}
export async function POST(request: Request) {
  const u = await getApiUser(); if (!u) return apiError(401,"AUTHENTICATION_REQUIRED","Sign in to prepare an application.");
  if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin) return apiError(403,"ORIGIN_MISMATCH","Continue from CourseCompass.");
  const b = await readJsonObject(request); if (!b.ok) return b.response;
  const p = command.safeParse(b.value); if (!p.success) return apiError(422,"INVALID_APPLICATION","Choose a valid application and progress update.");
  try {
    const savedProfile = await getApplicationProfile(u.id);
    if (!savedProfile?.completedAt || profileIssues(savedProfile.profile).length) return apiError(409,"PROFILE_REQUIRED","Complete your application profile before continuing.");
    const target = await resolveGuidedTarget(p.data); if (!target) return apiError(404,"APPLICATION_TARGET_NOT_FOUND","That published application route could not be found.");
    if (p.data.action === "open" && (!target.url || !p.data.acknowledged)) return apiError(422,"DESTINATION_CONFIRMATION_REQUIRED",target.url ? "Confirm that you will complete and submit on the official website." : "An official application destination has not been verified. Use the correction link to request one.");
    const s = target.selection, db = getD1(), now = new Date().toISOString();
    const existing = await db.prepare("SELECT * FROM guided_application_records WHERE owner_id=? AND target_type=? AND target_id=? AND window_id=? AND cycle=?").bind(u.id,s.type,s.id,s.windowId,target.cycle).first<Row>();
    if (p.data.action === "update" && !existing) return apiError(404,"APPLICATION_NOT_FOUND","Save this application preparation first.");
    let state = existing?.state ?? "preparing";
    if (p.data.action === "open" && ["preparing","portal_opened"].includes(state)) state = "portal_opened";
    if (p.data.action === "update" && p.data.state) state = p.data.state;
    // No institution-confirmed status is exposed by a guided redirect.
    const reportedSubmittedAt = existing?.reported_submitted_at ?? (state === "reported_submitted" ? now : null);
    const allowed = new Set(target.documents), checklist = [...new Set(p.data.checklist)].filter(x => allowed.has(x));
    const id = existing?.id ?? crypto.randomUUID(), openedAt = p.data.action === "open" ? now : existing?.opened_at ?? null;
    const reference = p.data.action === "update" ? p.data.reference : existing?.reference ?? "";
    await db.prepare("INSERT INTO guided_application_records (id,owner_id,target_type,target_id,window_id,cycle,title,provider,state,checklist_json,reference,official_url,opened_at,reported_submitted_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id,target_type,target_id,window_id,cycle) DO UPDATE SET state=excluded.state,checklist_json=excluded.checklist_json,reference=excluded.reference,official_url=excluded.official_url,opened_at=excluded.opened_at,reported_submitted_at=excluded.reported_submitted_at,title=excluded.title,provider=excluded.provider,updated_at=excluded.updated_at").bind(id,u.id,s.type,s.id,s.windowId,target.cycle,target.title,target.provider,state,JSON.stringify(checklist),reference,target.url,openedAt,reportedSubmittedAt,now,now).run();
    const row = await db.prepare("SELECT * FROM guided_application_records WHERE owner_id=? AND target_type=? AND target_id=? AND window_id=? AND cycle=?").bind(u.id,s.type,s.id,s.windowId,target.cycle).first<Row>();
    if (!row) throw new Error("Saved application readback unavailable");
    await writeAuditLog(u.email,`guided_application.${p.data.action}`,"guided_application",row.id,{type:s.type,targetId:s.id,state,transport:"guided_redirect",submittedToProvider:false});
    return apiSuccess({record:view(row),...(p.data.action === "open" ? {url:target.url} : {}),submittedToProvider:false,profileTransferred:false});
  } catch { return apiError(503,"APPLICATION_SAVE_UNAVAILABLE","Your progress could not be saved. Please try again before leaving this page."); }
}
export async function DELETE(request: Request) {
  const u=await getApiUser();if(!u)return apiError(401,"AUTHENTICATION_REQUIRED","Sign in to remove preparation records.");
  if(request.headers.get("origin")&&request.headers.get("origin")!==new URL(request.url).origin)return apiError(403,"ORIGIN_MISMATCH","Remove preparation from CourseCompass.");
  const b=await readJsonObject(request);if(!b.ok)return b.response;
  if(typeof b.value.id!=="string")return apiError(422,"INVALID_ID","Choose a preparation record.");
  const r=await getD1().prepare("DELETE FROM guided_application_records WHERE id=? AND owner_id=?").bind(b.value.id,u.id).run();
  return r.meta.changes?apiSuccess({deleted:true}):apiError(404,"APPLICATION_NOT_FOUND","That preparation record was not found.");
}
