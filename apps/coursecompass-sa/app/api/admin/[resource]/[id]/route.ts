import { apiSuccess, readJsonObject } from "@/lib/api-response";
import { isAdminResource } from "@/lib/admin-domain";
import { getOperationalResource, updateAdminUser, updateOperationalResource } from "@/lib/admin-operations-service";
import { adminRouteError, enforceAdminMutation, isResponse, requireAdminApiUser } from "@/lib/admin-route";
import { archiveAdminResource, auditContextFromRequest, getAdminResource, updateAdminResource } from "@/lib/admin-service";

export const runtime = "edge";

export async function GET(_request: Request, context: { params: Promise<{ resource: string; id: string }> }) {
  const user = await requireAdminApiUser();
  if (isResponse(user)) return user;
  try {
    const { resource, id } = await context.params;
    return apiSuccess(isAdminResource(resource) ? await getAdminResource(resource, id, user) : await getOperationalResource(resource, id, user));
  } catch (error) { return adminRouteError(error); }
}

export async function PATCH(request: Request, context: { params: Promise<{ resource: string; id: string }> }) {
  const user = await requireAdminApiUser();
  if (isResponse(user)) return user;
  const guard = enforceAdminMutation(request, user); if (guard) return guard;
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  try {
    const { resource, id } = await context.params;
    if (resource === "users") return apiSuccess(await updateAdminUser(id, body.value, user, auditContextFromRequest(request)));
    return apiSuccess(isAdminResource(resource) ? await updateAdminResource(resource, id, body.value, user, auditContextFromRequest(request)) : await updateOperationalResource(resource, id, body.value, user, auditContextFromRequest(request)));
  } catch (error) { return adminRouteError(error); }
}

export async function DELETE(request: Request, context: { params: Promise<{ resource: string; id: string }> }) {
  const user = await requireAdminApiUser();
  if (isResponse(user)) return user;
  const guard = enforceAdminMutation(request, user); if (guard) return guard;
  try {
    const { resource, id } = await context.params;
    if (!isAdminResource(resource)) throw new Error("Unsupported resource");
    return apiSuccess(await archiveAdminResource(resource, id, true, user, auditContextFromRequest(request)));
  } catch (error) { return adminRouteError(error); }
}
