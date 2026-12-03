import { apiSuccess } from "@/lib/api-response";
import { adminRouteError, enforceAdminMutation, isResponse, requireAdminApiUser } from "@/lib/admin-route";
import { auditContextFromRequest, executeImportJob } from "@/lib/admin-service";

export const runtime = "edge";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireAdminApiUser("data.import"); if (isResponse(user)) return user;
  const guard = enforceAdminMutation(request, user, 10); if (guard) return guard;
  try { return apiSuccess(await executeImportJob((await context.params).id, user, auditContextFromRequest(request))); }
  catch (error) { return adminRouteError(error); }
}
