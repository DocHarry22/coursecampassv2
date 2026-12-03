import { apiSuccess, readJsonObject } from "@/lib/api-response";
import { isAdminResource, parseCsv } from "@/lib/admin-domain";
import { adminRouteError, enforceAdminMutation, isResponse, requireAdminApiUser } from "@/lib/admin-route";
import { auditContextFromRequest, createImportJob } from "@/lib/admin-service";

export const runtime = "edge";

export async function POST(request: Request) {
  const user = await requireAdminApiUser("data.import");
  if (isResponse(user)) return user;
  const guard = enforceAdminMutation(request, user, 20); if (guard) return guard;
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2_000_000) return new Response(JSON.stringify({ ok: false, error: { code: "FILE_TOO_LARGE", message: "CSV files must be smaller than 2 MB." } }), { status: 413, headers: { "content-type": "application/json" } });
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  try {
    const resource = String(body.value.resource ?? "courses");
    if (!isAdminResource(resource)) throw new Error("Unsupported import resource");
    const csv = String(body.value.csv ?? "");
    const rows = Array.isArray(body.value.rows) ? body.value.rows as Array<Record<string, unknown>> : parseCsv(csv);
    return apiSuccess(await createImportJob(resource, String(body.value.fileName ?? "import.csv"), rows, body.value.columnMap as Record<string, string> ?? {}, user, auditContextFromRequest(request)), 201);
  } catch (error) { return adminRouteError(error); }
}
