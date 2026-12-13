import { requireFeatureAccess } from "@/lib/access/server";
import { ensureDatabaseSchema, getD1 } from "@/db/runtime";
import { apiError, apiSuccess, cleanText, readJsonObject } from "@/lib/api-response";
import { getApiUser } from "@/lib/server-auth";

export const runtime = "edge";

const recordTypes = ["institution", "programme", "aps_rule", "career", "bursary", "learnership", "deadline", "guide"];

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return apiError(403, "ORIGIN_NOT_ALLOWED", "Submit corrections from the CourseCompass website.");
      }
    } catch {
      return apiError(403, "ORIGIN_NOT_ALLOWED", "Submit corrections from the CourseCompass website.");
    }
  }

  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in before submitting a data correction.");

  const denial = await requireFeatureAccess(user, "source_corrections");
  if (denial) return denial;
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const recordType = cleanText(body.value.recordType, 40);
  const recordId = cleanText(body.value.recordId, 160);
  const message = cleanText(body.value.message, 3000);
  const sourceUrl = cleanText(body.value.sourceUrl, 500);
  if (!recordTypes.includes(recordType) || !recordId || message.length < 20) {
    return apiError(422, "VALIDATION_ERROR", "Choose a record type, identify the record and explain the correction in at least 20 characters.");
  }
  if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) {
    return apiError(422, "VALIDATION_ERROR", "Supporting links must use HTTPS.");
  }

  try {
    await ensureDatabaseSchema();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await getD1().prepare(
      `INSERT INTO correction_requests
        (id, requester_email, record_type, record_id, message, source_url, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?)`,
    ).bind(id, user.email, recordType, recordId, message, sourceUrl || null, now, now).run();

    return apiSuccess({ id, status: "open", submittedAt: now }, 201);
  } catch {
    return apiError(503, "CORRECTION_UNAVAILABLE", "The review queue is temporarily unavailable. Please try again.");
  }
}
