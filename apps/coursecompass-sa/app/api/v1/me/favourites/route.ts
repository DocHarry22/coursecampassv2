import { ensureDatabaseSchema, getD1 } from "@/db/runtime";
import { apiError, apiSuccess, cleanText, readJsonObject } from "@/lib/api-response";
import { careers, programmes } from "@/lib/coursecompass";
import { findMockCourse } from "@/lib/courses/course-data";
import { getApiUser } from "@/lib/server-auth";

export const runtime = "edge";

export async function POST(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to save a favourite.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const itemType = body.value.itemType;
  const itemId = cleanText(body.value.itemId, 120);
  if ((itemType !== "programme" && itemType !== "career") || !itemId) return apiError(422, "VALIDATION_ERROR", "Choose a valid programme or career.");
  const baseCourseId = itemId.replace(/-catalogue-\d+$/, "");
  const exists = itemType === "programme" ? programmes.some((item) => item.id === itemId) || Boolean(findMockCourse(baseCourseId)) : careers.some((item) => item.id === itemId);
  if (!exists) return apiError(404, "ITEM_NOT_FOUND", "That catalogue item could not be found.");
  await ensureDatabaseSchema();
  const id = crypto.randomUUID();
  try {
    await getD1().prepare(
      "INSERT INTO favourites (id, user_email, item_type, item_id, created_at) VALUES (?, ?, ?, ?, ?)",
    ).bind(id, user.email, itemType, itemId, new Date().toISOString()).run();
  } catch {
    return apiError(409, "ALREADY_SAVED", "This item is already in your saved list.");
  }
  return apiSuccess({ id, itemType, itemId }, 201);
}

export async function DELETE(request: Request): Promise<Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to remove a favourite.");
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const id = cleanText(body.value.id, 80);
  const result = await ensureDatabaseSchema().then(() => getD1().prepare("DELETE FROM favourites WHERE id = ? AND user_email = ?").bind(id, user.email).run());
  if (!result.meta.changes) return apiError(404, "FAVOURITE_NOT_FOUND", "That saved item was not found.");
  return apiSuccess({ deleted: true, id });
}
