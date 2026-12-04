import { ensureDatabaseSchema, getD1 } from "@/db/runtime";
import { apiError, apiSuccess, cleanText, readJsonObject, isUniqueConflict } from "@/lib/api-response";
import { getPublishedOffering } from "@/lib/catalogue/server";
import { institutions, programmes } from "@/lib/coursecompass";
import { getApiUser, writeAuditLog } from "@/lib/server-auth";

export const runtime = "edge";

const statuses = ["considering", "preparing_documents", "ready_to_apply", "submitted", "awaiting_response", "conditional_offer", "accepted", "rejected", "waitlisted", "registered"];

export async function POST(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to track an application.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const institutionId = cleanText(body.value.institutionId, 120);
  let programmeId = cleanText(body.value.programmeId, 160);
  const status = cleanText(body.value.status, 40) || "considering";
  let published: Awaited<ReturnType<typeof getPublishedOffering>> = null;
  try { published = programmeId.startsWith("cc-") ? await getPublishedOffering(programmeId) : null;
  } catch { return apiError(503, "CATALOGUE_UNAVAILABLE", "The published catalogue is temporarily unavailable."); }
  if (published) programmeId = published.id;
  const programme = published ?? programmes.find((item) => item.id === programmeId);
  if ((!published && !institutions.some((item) => item.id === institutionId)) || !programme || programme.institutionId !== institutionId || !statuses.includes(status)) {
    return apiError(422, "VALIDATION_ERROR", "Choose a valid institution, programme and application status.");
  }
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await ensureDatabaseSchema();
  try {
    await getD1().prepare(
      `INSERT INTO application_records
        (id, user_email, institution_id, programme_id, status, application_number, checklist_json, notes, submitted_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, '', NULL, ?, ?)`,
    ).bind(id, user.email, institutionId, programmeId, status, JSON.stringify(["Academic results", "Identity details", "Institution-specific supporting documents"]), now, now).run();
  } catch (error) {
    if (!isUniqueConflict(error)) return apiError(503, "SAVE_UNAVAILABLE", "Your choice could not be saved. Please try again.");
    return apiError(409, "APPLICATION_EXISTS", "This programme is already in your application tracker.");
  }
  await writeAuditLog(user.email, "application.create", "application", id);
  return apiSuccess({ id, institutionId, programmeId, status, createdAt: now, updatedAt: now }, 201);
}

export async function PATCH(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to update an application.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const id = cleanText(body.value.id, 80);
  const status = cleanText(body.value.status, 40);
  const notes = cleanText(body.value.notes, 2000);
  const applicationNumber = cleanText(body.value.applicationNumber, 120);
  if (!id || !statuses.includes(status)) return apiError(422, "VALIDATION_ERROR", "Choose a valid application status.");
  await ensureDatabaseSchema();
  const result = await getD1().prepare(
    `UPDATE application_records SET status = ?, notes = ?, application_number = ?,
      submitted_at = CASE WHEN ? = 'submitted' AND submitted_at IS NULL THEN ? ELSE submitted_at END,
      updated_at = ? WHERE id = ? AND user_email = ?`,
  ).bind(status, notes, applicationNumber || null, status, new Date().toISOString(), new Date().toISOString(), id, user.email).run();
  if (!result.meta.changes) return apiError(404, "APPLICATION_NOT_FOUND", "That application record was not found.");
  await writeAuditLog(user.email, "application.update", "application", id, { status });
  return apiSuccess({ id, status, notes, applicationNumber });
}

export async function DELETE(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to remove an application.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const id = cleanText(body.value.id, 80);
  await ensureDatabaseSchema();
  const result = await getD1().prepare("DELETE FROM application_records WHERE id = ? AND user_email = ?").bind(id, user.email).run();
  if (!result.meta.changes) return apiError(404, "APPLICATION_NOT_FOUND", "That application record was not found.");
  await writeAuditLog(user.email, "application.delete", "application", id);
  return apiSuccess({ deleted: true, id });
}
