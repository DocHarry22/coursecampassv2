import { apiError } from "@/lib/api-response";
import { AdminServiceError } from "@/lib/admin-service";
import { can, getApiUser, getEffectiveAdminRole, type AppUser } from "@/lib/server-auth";
import type { AdminPermission } from "@/lib/admin-permissions";

const mutationWindows = new Map<string, { count: number; resetAt: number }>();

export async function requireAdminApiUser(permission: AdminPermission = "dashboard.read"): Promise<AppUser | Response> {
  const user = await getApiUser();
  if (!user) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to access CourseCompass administration.");
  if (!can(getEffectiveAdminRole(user), permission)) return apiError(403, "PERMISSION_DENIED", "Your administrator role does not allow this action.");
  return user;
}

export function isResponse(value: AppUser | Response): value is Response {
  return value instanceof Response;
}

export function adminRouteError(error: unknown): Response {
  if (error instanceof AdminServiceError) return apiError(error.status, error.code, error.message);
  return apiError(500, "ADMIN_OPERATION_FAILED", "The administrator operation could not be completed.");
}

export function enforceAdminMutation(request: Request, user: AppUser, limit = 90): Response | null {
  const requestUrl = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== requestUrl.origin) return apiError(403, "CSRF_CHECK_FAILED", "The request origin is not allowed.");
    } catch { return apiError(403, "CSRF_CHECK_FAILED", "The request origin is not valid."); }
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (request.method !== "DELETE" && !contentType.toLowerCase().startsWith("application/json")) return apiError(415, "CONTENT_TYPE_REQUIRED", "Administrator writes require JSON content.");
  const now = Date.now();
  const key = `${user.email}:${requestUrl.pathname}`;
  const window = mutationWindows.get(key);
  if (!window || window.resetAt <= now) mutationWindows.set(key, { count: 1, resetAt: now + 60_000 });
  else {
    window.count += 1;
    if (window.count > limit) return apiError(429, "RATE_LIMITED", "Too many administrator requests. Try again shortly.");
  }
  return null;
}
