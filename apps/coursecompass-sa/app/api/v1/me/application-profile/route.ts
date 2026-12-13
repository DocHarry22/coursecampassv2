import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { getApiAccountForRead, getApiUser, writeAuditLog } from "@/lib/server-auth";
import { getD1 } from "@/db/runtime";
import { ageOn, applicationProfileSchema, profileIssues, PROFILE_CONSENT_VERSION } from "@/lib/applications/model";
import { getApplicationProfile, sealProfile } from "@/lib/applications/profile-store";
export const runtime = "edge";

export async function GET() {
  const user = await getApiAccountForRead();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to view your private application profile.");
  try { return apiSuccess(await getApplicationProfile(user.id)); }
  catch { return apiError(503, "PROFILE_UNAVAILABLE", "Your private profile is temporarily unavailable. Please try again."); }
}
export async function PUT(request: Request) {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to save your application profile.");
  if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin) return apiError(403, "ORIGIN_MISMATCH", "Save your profile from CourseCompass.");
  const b = await readJsonObject(request); if (!b.ok) return b.response;
  const parsed = applicationProfileSchema.safeParse(b.value.profile);
  if (!parsed.success) return apiError(422, "INVALID_PROFILE", "Check the profile fields and email format.", parsed.error.issues.map(x => `${x.path.join(".")}: ${x.message}`));
  const p = parsed.data, issues = profileIssues(p), age = ageOn(p.dateOfBirth);
  if (!p.ageGroup || !p.consentToStore) return apiError(422, "CONSENT_REQUIRED", "Choose your age group and confirm permission to store this profile.");
  if ((p.ageGroup === "under18" || (age !== null && age < 18)) && (!p.guardianName || !p.guardianRelationship || !p.guardianContact || !p.guardianConsent)) return apiError(422, "GUARDIAN_PERMISSION_REQUIRED", "A parent or legal guardian must complete their details and confirm permission before a minor's profile is saved.");
  if (b.value.complete === true && issues.length) return apiError(422, "PROFILE_INCOMPLETE", "Complete the required details before continuing.", issues);
  try {
    const now = new Date().toISOString(), completedAt = issues.length ? null : now;
    const payload = await sealProfile(p, user.id);
    await getD1().prepare("INSERT INTO learner_application_profiles (owner_id,encrypted_payload,consent_version,completed_at,created_at,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(owner_id) DO UPDATE SET encrypted_payload=excluded.encrypted_payload,consent_version=excluded.consent_version,completed_at=excluded.completed_at,updated_at=excluded.updated_at").bind(user.id, payload, PROFILE_CONSENT_VERSION, completedAt, now, now).run();
    await writeAuditLog(user.email, "application_profile.save", "application_profile", user.id, { complete: Boolean(completedAt), consentVersion: PROFILE_CONSENT_VERSION });
    return apiSuccess({ saved: true, completedAt, updatedAt: now, issues });
  } catch { return apiError(503, "PROFILE_SAVE_UNAVAILABLE", "Your private profile could not be saved. Your entries remain on this page; try again."); }
}
export async function DELETE(request: Request) {
  const user = await getApiUser(); if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to delete your profile.");
  if (request.headers.get("origin") && request.headers.get("origin") !== new URL(request.url).origin) return apiError(403, "ORIGIN_MISMATCH", "Delete your profile from CourseCompass.");
  const b = await readJsonObject(request); if (!b.ok) return b.response;
  if (b.value.confirm !== "DELETE PROFILE") return apiError(422, "CONFIRMATION_REQUIRED", "Confirm deletion of your private application profile.");
  try { await getD1().batch(["study_shares","companion_grants","companion_devices","companion_plans","learner_application_profiles"].map(table=>getD1().prepare(`DELETE FROM ${table} WHERE owner_id=?`).bind(user.id))); return apiSuccess({ deleted: true }); }
  catch { return apiError(503, "PROFILE_DELETE_UNAVAILABLE", "Your private profile could not be deleted. Please try again."); }
}
