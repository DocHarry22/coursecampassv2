import { ensureDatabaseSchema, getD1 } from "@/db/runtime";
import { apiError, apiSuccess, cleanText, readJsonObject } from "@/lib/api-response";
import { isSubjectMarks, validateSubjectMarks } from "@/lib/coursecompass";
import { getApiUser, writeAuditLog } from "@/lib/server-auth";

export const runtime = "edge";

export async function POST(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to save an academic profile.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const label = cleanText(body.value.label, 80);
  const grade = cleanText(body.value.grade, 24);
  const examStage = cleanText(body.value.examStage, 40);
  const subjects = body.value.subjects;
  const subjectIssues = validateSubjectMarks(subjects);
  if (!label || !grade || !examStage || !isSubjectMarks(subjects) || subjectIssues.length || subjects.length < 4 || subjects.length > 14) {
    return apiError(422, "VALIDATION_ERROR", "Add a profile label, grade, exam stage and 4–14 unique, valid subject marks.", subjectIssues.map((issue) => issue.message));
  }
  const interests = Array.isArray(body.value.interests) ? body.value.interests.slice(0, 30) : [];
  const preferences = body.value.preferences && typeof body.value.preferences === "object" ? body.value.preferences : {};
  await ensureDatabaseSchema();
  const database = getD1();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await database.prepare(
      `INSERT INTO academic_profiles
        (id, user_email, label, grade, exam_stage, subjects_json, interests_json, preferences_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, user.email, label, grade, examStage, JSON.stringify(subjects), JSON.stringify(interests), JSON.stringify(preferences), now, now).run();
  } catch {
    return apiError(409, "PROFILE_EXISTS", "You already have a profile with this label. Choose another label.");
  }
  await writeAuditLog(user.email, "profile.create", "academic_profile", id);
  return apiSuccess({ id, label, grade, examStage, subjects, interests, preferences, createdAt: now, updatedAt: now }, 201);
}

export async function PATCH(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to update an academic profile.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const id = cleanText(body.value.id, 80);
  const label = cleanText(body.value.label, 80);
  const grade = cleanText(body.value.grade, 24);
  const examStage = cleanText(body.value.examStage, 40);
  const subjects = body.value.subjects;
  const subjectIssues = validateSubjectMarks(subjects);
  if (!id || !label || !grade || !examStage || !isSubjectMarks(subjects) || subjectIssues.length || subjects.length < 4 || subjects.length > 14) {
    return apiError(422, "VALIDATION_ERROR", "Choose a profile and provide a label, grade, exam stage and 4–14 unique, valid subject marks.", subjectIssues.map((issue) => issue.message));
  }
  const interests = Array.isArray(body.value.interests) ? body.value.interests.slice(0, 30) : [];
  const preferences = body.value.preferences && typeof body.value.preferences === "object" ? body.value.preferences : {};
  await ensureDatabaseSchema();
  const now = new Date().toISOString();
  try {
    const result = await getD1().prepare(
      `UPDATE academic_profiles SET label = ?, grade = ?, exam_stage = ?, subjects_json = ?,
        interests_json = COALESCE(?,interests_json), preferences_json = COALESCE(?,preferences_json), updated_at = ?
       WHERE id = ? AND user_email = ? AND archived_at IS NULL`,
    ).bind(label, grade, examStage, JSON.stringify(subjects), body.value.interests===undefined?null:JSON.stringify(interests), body.value.preferences===undefined?null:JSON.stringify(preferences), now, id, user.email).run();
    if (!result.meta.changes) return apiError(404, "PROFILE_NOT_FOUND", "That profile was not found.");
  } catch {
    return apiError(409, "PROFILE_EXISTS", "You already have another profile with this label.");
  }
  await writeAuditLog(user.email, "profile.update", "academic_profile", id);
  return apiSuccess({ id, label, grade, examStage, subjects, interests, preferences, updatedAt: now });
}

export async function DELETE(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to remove a profile.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const id = cleanText(body.value.id, 80);
  if (!id) return apiError(422, "VALIDATION_ERROR", "A profile id is required.");
  await ensureDatabaseSchema();
  const result = await getD1().prepare("DELETE FROM academic_profiles WHERE id = ? AND user_email = ?").bind(id, user.email).run();
  if (!result.meta.changes) return apiError(404, "PROFILE_NOT_FOUND", "That profile was not found.");
  await writeAuditLog(user.email, "profile.delete", "academic_profile", id);
  return apiSuccess({ deleted: true, id });
}
