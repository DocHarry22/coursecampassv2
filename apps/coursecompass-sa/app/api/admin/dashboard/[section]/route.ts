import { apiSuccess } from "@/lib/api-response";
import { adminRouteError, isResponse, requireAdminApiUser } from "@/lib/admin-route";
import { getDashboardSection } from "@/lib/admin-service";

export const runtime = "edge";

export async function GET(request: Request, context: { params: Promise<{ section: string }> }) {
  const user = await requireAdminApiUser("dashboard.read");
  if (isResponse(user)) return user;
  try {
    const { section } = await context.params;
    return apiSuccess(await getDashboardSection(section, user, new URL(request.url).searchParams));
  } catch (error) { return adminRouteError(error); }
}

