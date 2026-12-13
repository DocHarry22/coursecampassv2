import { getApiUser } from "@/lib/server-auth";
import { apiError } from "@/lib/api-response";
import { canReviewContributions, contributionApiError } from "@/lib/resources/contribution-access";
import { contributionIdSchema } from "@/lib/resources/contribution-fields";
import { reviewContribution } from "@/lib/resources/contributions";
import { copyResponse, readCopy } from "@/lib/resources/documents";

export async function GET(request: Request) {
  const user = await getApiUser();
  if (!user || !canReviewContributions(user)) return apiError(403, "REVIEW_ONLY", "Editorial access required.");
  const id = contributionIdSchema.safeParse(new URL(request.url).searchParams.get("id"));
  if (!id.success) return apiError(404, "MISSING", "No copy found.");
  try {
    const record = await reviewContribution(id.data, user.id);
    if (!record.document || record.isOwn || record.status === "declined" ||
      (record.status === "withdrawn" && record.lastAction !== "withdraw_link")) {
      return apiError(404, "MISSING", "No copy available.");
    }
    return copyResponse(await readCopy(id.data));
  } catch (error) { return contributionApiError(error); }
}
