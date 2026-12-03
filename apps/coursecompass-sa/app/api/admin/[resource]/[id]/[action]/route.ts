import { apiSuccess, readJsonObject } from "@/lib/api-response";
import { isAdminResource } from "@/lib/admin-domain";
import { actOnOperationalResource } from "@/lib/admin-operations-service";
import { adminRouteError, enforceAdminMutation, isResponse, requireAdminApiUser } from "@/lib/admin-route";
import { archiveAdminResource, auditContextFromRequest, rollbackImportJob, verifyAdminResource } from "@/lib/admin-service";

export const runtime = "edge";

export async function POST(request: Request, context: { params: Promise<{ resource: string; id: string; action: string }> }) {
  const user = await requireAdminApiUser();
  if (isResponse(user)) return user;
  const guard = enforceAdminMutation(request, user); if (guard) return guard;
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  try {
    const { resource, id, action } = await context.params;
    const requestContext = auditContextFromRequest(request);
    if (resource === "imports" && action === "rollback") return apiSuccess(await rollbackImportJob(id, user, requestContext));
    if (isAdminResource(resource)) {
      if (action === "archive") return apiSuccess(await archiveAdminResource(resource, id, true, user, requestContext));
      if (action === "restore") return apiSuccess(await archiveAdminResource(resource, id, false, user, requestContext));
      if (action === "verify") return apiSuccess(await verifyAdminResource(resource, id, body.value, user, requestContext));
    }
    return apiSuccess(await actOnOperationalResource(resource, id, action, body.value, user, requestContext));
  } catch (error) { return adminRouteError(error); }
}
