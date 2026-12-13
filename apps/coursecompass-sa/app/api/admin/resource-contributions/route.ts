import { enforceAdminMutation } from "@/lib/admin-route";
import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { getApiUser } from "@/lib/server-auth";
import { canPublishContributions, canReviewContributions, contributionApiError, verifyContributionOrigin } from "@/lib/resources/contribution-access";
import { contributionIdSchema, decisionSchema } from "@/lib/resources/contribution-fields";
import { decideContribution, listReviewQueue, reviewContribution } from "@/lib/resources/contributions";

export const runtime = "edge";

const denied = (signedIn: boolean) => apiError(signedIn ? 403 : 401, "RESOURCE_REVIEW_REQUIRED", "Resource review requires a global editorial role.");

export async function GET(request: Request) {
  try {
    const actor = await getApiUser();
    if (!actor || !canReviewContributions(actor)) return denied(Boolean(actor));
    const query = new URL(request.url).searchParams;
    const id = query.get("id");
    if (id !== null) {
      if (!contributionIdSchema.safeParse(id).success) return apiError(404, "CONTRIBUTION_NOT_FOUND", "This contribution is not available.");
      return apiSuccess(await reviewContribution(id, actor.id));
    }
    const page = Number(query.get("page") ?? "1");
    if (!Number.isSafeInteger(page) || page < 1 || page > 10_000) return apiError(422, "INVALID_PAGE", "Choose a valid queue page.");
    return apiSuccess(await listReviewQueue(query.get("status") ?? "open", (page - 1) * 30));
  } catch (error) {
    return contributionApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await getApiUser();
    if (!actor || !canReviewContributions(actor)) return denied(Boolean(actor));
    const requestError = verifyContributionOrigin(request) ?? enforceAdminMutation(request, actor);
    if (requestError) return requestError;
    const body = await readJsonObject(request);
    if (!body.ok) return body.response;
    const parsed = decisionSchema.safeParse(body.value);
    if (!parsed.success) return apiError(422, "INVALID_REVIEW_DECISION", "Check the decision, status and evidence.");
    const decision = parsed.data;
    if (["publish", "withdraw_link", "restore", "hide_resource", "restore_resource"].includes(decision.action)
      && !canPublishContributions(actor)) return apiError(403, "PUBLISHING_PERMISSION_REQUIRED", "This action requires publishing permission.");
    return apiSuccess(await decideContribution(actor.id, decision));
  } catch (error) {
    return contributionApiError(error);
  }
}
