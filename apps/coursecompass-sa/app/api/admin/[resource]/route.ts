import { apiSuccess, readJsonObject } from "@/lib/api-response";
import { isAdminResource } from "@/lib/admin-domain";
import { listOperationalResource, createOperationalResource } from "@/lib/admin-operations-service";
import { adminRouteError, enforceAdminMutation, isResponse, requireAdminApiUser } from "@/lib/admin-route";
import { auditContextFromRequest, createAdminResource, listAdminResources } from "@/lib/admin-service";

export const runtime = "edge";

export async function GET(request: Request, context: { params: Promise<{ resource: string }> }) {
  const user = await requireAdminApiUser();
  if (isResponse(user)) return user;
  try {
    const { resource } = await context.params;
    const searchParams = new URL(request.url).searchParams;
    return apiSuccess(isAdminResource(resource) ? await listAdminResources(resource, user, searchParams) : await listOperationalResource(resource, user, searchParams));
  } catch (error) { return adminRouteError(error); }
}

export async function POST(request: Request, context: { params: Promise<{ resource: string }> }) {
  const user = await requireAdminApiUser();
  if (isResponse(user)) return user;
  const guard = enforceAdminMutation(request, user); if (guard) return guard;
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  try {
    const { resource } = await context.params;
    const result = isAdminResource(resource)
      ? await createAdminResource(resource, body.value, user, auditContextFromRequest(request))
      : await createOperationalResource(resource, body.value, user, auditContextFromRequest(request));
    return apiSuccess(result, 201);
  } catch (error) { return adminRouteError(error); }
}
