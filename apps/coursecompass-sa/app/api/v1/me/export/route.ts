import {personalExport} from "@/lib/alerts/store";
import {readPlan} from "@/lib/calendar/server";
import { ensureDatabaseSchema, getD1, parseJson } from "@/db/runtime";
import { apiError } from "@/lib/api-response";
import { getApiUser } from "@/lib/server-auth";
import { unseal } from "@/lib/applications/assisted/crypto";
import { getApplicationProfile } from "@/lib/applications/profile-store";
import { listPackProgress, listResourceBookmarks } from "@/lib/resources/bookmarks";
import { accountContributions } from "@/lib/resources/contributions";
import {listStoredPlans} from "@/lib/planning/store";

export const runtime = "edge";

import {exportShares} from "@/lib/sharing/server";
export async function GET(): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to export your data.");
  await ensureDatabaseSchema();
  const database = getD1();
  const [profiles, favourites, applications, corrections, fundingApplications, fundingWatches, fundingNotifications, resourceBookmarks, resourceContributions, studyPacks] = await Promise.all([
    database.prepare("SELECT * FROM academic_profiles WHERE user_email = ?").bind(user.email).all<Record<string, string>>(),
    database.prepare("SELECT * FROM favourites WHERE user_email = ?").bind(user.email).all<Record<string, string>>(),
    database.prepare("SELECT * FROM application_records WHERE user_email = ?").bind(user.email).all<Record<string, string>>(),
    database.prepare(
      `SELECT id, record_type AS recordType, record_id AS recordId, message,
        source_url AS sourceUrl, status, created_at AS createdAt, updated_at AS updatedAt
       FROM correction_requests WHERE requester_email = ? ORDER BY created_at DESC`,
    ).bind(user.email).all<Record<string, string>>(),
    database.prepare("SELECT * FROM funding_applications WHERE user_email = ?").bind(user.email).all<Record<string,string>>(),
    database.prepare("SELECT * FROM funding_watches WHERE user_email = ?").bind(user.email).all<Record<string,string>>(),
    database.prepare("SELECT * FROM funding_notifications WHERE user_email = ?").bind(user.email).all<Record<string,string>>(),
    listResourceBookmarks(user.id, database),
    accountContributions(user.id, database),
    listPackProgress(user.id, undefined, database),
  ]);
  const history=await Promise.all([
    database.prepare("SELECT plan,status,expires_at,created_at FROM subscription_events WHERE owner_id=?").bind(user.id).all(),
    database.prepare("SELECT plan,feature,source,expires_at,revoked_at FROM feature_grants WHERE owner_id=?").bind(user.id).all(),
  ]).catch(()=>null);
  const payload = {
    studyShares:user.preview?[]:await exportShares(user.id),
    alerts:await personalExport(user.id,user.email),
    applicationPlan: (await readPlan(user.id)).plan,
    applicationProfile: await getApplicationProfile(user.id),
    planningScenarios: user.preview ? [] : await listStoredPlans(user.id,database),
    companionPlans: await Promise.all((await database.prepare("SELECT * FROM companion_plans WHERE owner_id=?").bind(user.id).all<Record<string,string>>()).results.map(async ({encrypted_snapshot,...p})=>({...p,snapshot:await unseal(encrypted_snapshot,user.id)}))),
    companionDevices: (await database.prepare("SELECT id,name,created_at,revoked_at FROM companion_devices WHERE owner_id=?").bind(user.id).all()).results,
    guidedApplications: (await database.prepare("SELECT id,target_type,target_id,window_id,cycle,title,provider,state,checklist_json,reference,opened_at,reported_submitted_at,created_at,updated_at FROM guided_application_records WHERE owner_id=?").bind(user.id).all()).results,
    subscriptions: history?.[0].results??null,
    benefits: history?.[1].results??null,
    ...(!history?{planNotice:"Plan history temporarily unavailable. Request a fresh export later."}:{}),
    exportedAt: new Date().toISOString(),
    account: { email: user.email, displayName: user.displayName, role: user.role, createdAt: user.createdAt },
    academicProfiles: profiles.results.map((row) => ({
      id: row.id,
      label: row.label,
      grade: row.grade,
      examStage: row.exam_stage,
      subjects: parseJson(row.subjects_json, []),
      interests: parseJson(row.interests_json, []),
      preferences: parseJson(row.preferences_json, {}),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
    favourites: favourites.results,
    resourceBookmarks,
    studyPacks,
    resourceContributions,
    applications: applications.results.map((row) => ({ ...row, checklist_json: parseJson(row.checklist_json, []) })),
    correctionRequests: corrections.results,
    fundingApplications: fundingApplications.results.map(({checklist_json,...r})=>({...r,checklist:parseJson(checklist_json,[])})),
    fundingWatches: fundingWatches.results.map(({filters_json,...r})=>({...r,filters:parseJson(filters_json,{})})),
    fundingNotifications: fundingNotifications.results,
    exportNote: "Operational security logs are not included in this self-service export.",
  };
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Disposition": 'attachment; filename="coursecompass-data-export.json"',
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
