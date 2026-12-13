import { apiError } from "@/lib/api-response";
import { can, getEffectiveAdminRole, type AppUser } from "@/lib/server-auth";
import { ContributionError } from "./contribution-content";

export function canReviewContributions(user: AppUser | null) {
  return Boolean(user && !user.institutionId && can(getEffectiveAdminRole(user), "content.approve"));
}

export function canPublishContributions(user: AppUser) {
  return !user.institutionId && can(getEffectiveAdminRole(user), "content.publish");
}

export function verifyContributionOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== new URL(request.url).origin)) {
    return apiError(403, "ORIGIN_NOT_ALLOWED", "Open CourseCompass to make this change.");
  }
  return null;
}

export function contributionApiError(error: unknown) {
  if (error instanceof ContributionError) return apiError(error.status, error.code, error.message);
  return apiError(503, "CONTRIBUTIONS_UNAVAILABLE", "Resource contributions are temporarily unavailable. Try again.");
}
