import { getPublishedOfferings } from "@/lib/catalogue/server";
import { ensureDatabaseSchema, getD1, parseJson } from "@/db/runtime";
import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { getApiAccountForRead, getApiUser } from "@/lib/server-auth";

export const runtime = "edge";

export async function GET(): Promise<Response> {
  const user = await getApiAccountForRead();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to view your dashboard.");
  await ensureDatabaseSchema();
  const database = getD1();

  const [profiles, favourites, applications, catalogue, counts] = await Promise.all([
    database.prepare(
      `SELECT id, label, grade, exam_stage AS examStage, subjects_json AS subjectsJson,
        interests_json AS interestsJson, preferences_json AS preferencesJson,
        created_at AS createdAt, updated_at AS updatedAt
       FROM academic_profiles
       WHERE user_email = ? AND archived_at IS NULL
       ORDER BY updated_at DESC, id LIMIT 20`,
    ).bind(user.email).all<Record<string, string>>(),
    database.prepare(
      `SELECT id, item_type AS itemType, item_id AS itemId, created_at AS createdAt
       FROM favourites WHERE user_email = ? ORDER BY created_at DESC LIMIT 100`,
    ).bind(user.email).all<Record<string, string>>(),
    database.prepare(
      `SELECT id, institution_id AS institutionId, programme_id AS programmeId,
        status, application_number AS applicationNumber, checklist_json AS checklistJson,
        notes, submitted_at AS submittedAt, created_at AS createdAt, updated_at AS updatedAt
       FROM application_records WHERE user_email = ? ORDER BY updated_at DESC LIMIT 100`,
    ).bind(user.email).all<Record<string, string>>(),
    getPublishedOfferings(database),
    database.prepare(`SELECT
      (SELECT COUNT(*) FROM academic_profiles WHERE user_email = ? AND archived_at IS NULL) AS profiles,
      (SELECT COUNT(*) FROM favourites WHERE user_email = ?) AS favourites,
      (SELECT COUNT(*) FROM application_records WHERE user_email = ?) AS applications,
      (SELECT COUNT(*) FROM resource_bookmarks WHERE owner_id = ?) AS resourceBookmarks`
    ).bind(user.email, user.email, user.email, user.id).first<{
      profiles: number; favourites: number; applications: number; resourceBookmarks: number;
    }>(),
  ]);

  return apiSuccess({
    user: { id: user.id, displayName: user.displayName, email: user.email, role: user.role, createdAt: user.createdAt },
    profiles: user.preview ? [{id:"demo",label:"Sample results",grade:"Grade 12",examStage:"Final NSC results",
      subjects:[{subjectId:"mathematics",subjectName:"Mathematics",mark:76}],updatedAt:"2026-12-12"}] : profiles.results.map((row) => ({
      ...row,
      subjects: parseJson(row.subjectsJson, []),
      interests: parseJson(row.interestsJson, []),
      preferences: parseJson(row.preferencesJson, {}),
      subjectsJson: undefined,
      interestsJson: undefined,
      preferencesJson: undefined,
    })),
    favourites: favourites.results,
    catalogue: catalogue.map(({ id, name, institutionId, institutionName, qualificationType, province }) => ({
      id, name, institutionId, institutionName, qualificationType, province, slug: id,
    })),
    counts,
    applications: applications.results.map((row) => ({
      ...row,
      checklist: parseJson(row.checklistJson, []),
      checklistJson: undefined,
    })),
  });
}

export async function DELETE(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in before deleting your account.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  if (body.value.confirm !== "DELETE MY ACCOUNT") {
    return apiError(422, "CONFIRMATION_REQUIRED", "Enter the full account-deletion confirmation phrase.");
  }

  await ensureDatabaseSchema();
  const database = getD1();
  await database.batch([
    database.prepare("DELETE FROM study_shares WHERE owner_id=? OR recipient_id=?").bind(user.id,user.id),
    database.prepare("DELETE FROM study_review_codes WHERE recipient_id=?").bind(user.id),
    database.prepare("DELETE FROM alert_details WHERE notification_id IN (SELECT id FROM funding_notifications WHERE user_email=?)").bind(user.email),
    database.prepare("DELETE FROM alert_rules WHERE owner_id=?").bind(user.id),
    database.prepare("DELETE FROM alert_hours WHERE owner_id=?").bind(user.id),
    database.prepare("DELETE FROM application_plans WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM plan_previews WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM subscription_events WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM feature_grants WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM planning_scenarios WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM resource_bookmarks WHERE owner_id = ?").bind(user.id),
    database.prepare(`DELETE FROM resource_contributions WHERE owner_id = ?
      AND NOT EXISTS (SELECT 1 FROM resource_contribution_editions WHERE contribution_id = resource_contributions.id)`).bind(user.id),
    database.prepare(`UPDATE resource_contributions SET owner_id = NULL, payload_json = json_object('kind', kind),
      feedback = '', consent_version = NULL WHERE owner_id = ?`).bind(user.id),
    database.prepare("DELETE FROM companion_grants WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM companion_devices WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM companion_plans WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM learner_application_profiles WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM guided_application_records WHERE owner_id = ?").bind(user.id),
    database.prepare("DELETE FROM academic_profiles WHERE user_email = ?").bind(user.email),
    database.prepare("DELETE FROM favourites WHERE user_email = ?").bind(user.email),
    database.prepare("DELETE FROM application_records WHERE user_email = ?").bind(user.email),
    database.prepare("DELETE FROM funding_applications WHERE user_email = ?").bind(user.email),
    database.prepare("DELETE FROM funding_watches WHERE user_email = ?").bind(user.email),
    database.prepare("DELETE FROM funding_notifications WHERE user_email = ?").bind(user.email),
    database.prepare("DELETE FROM correction_requests WHERE requester_email = ?").bind(user.email),
    database.prepare("UPDATE correction_requests SET assigned_to_email = NULL WHERE assigned_to_email = ?").bind(user.email),
    database.prepare("DELETE FROM audit_logs WHERE actor_email = ?").bind(user.email),
    database.prepare("UPDATE content_records SET created_by_email = 'deleted-user' WHERE created_by_email = ?").bind(user.email),
    database.prepare("UPDATE content_records SET updated_by_email = 'deleted-user' WHERE updated_by_email = ?").bind(user.email),
    database.prepare("UPDATE verification_records SET verified_by_email = NULL WHERE verified_by_email = ?").bind(user.email),
    database.prepare("UPDATE platform_settings SET updated_by_email = 'deleted-user' WHERE updated_by_email = ?").bind(user.email),
    database.prepare("DELETE FROM user_accounts WHERE email = ?").bind(user.email),
  ]);
  return apiSuccess({ deleted: true });
}
