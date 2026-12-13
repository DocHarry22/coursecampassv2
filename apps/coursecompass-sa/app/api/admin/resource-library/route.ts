import { z } from "zod";
import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { enforceAdminMutation } from "@/lib/admin-route";
import { getApiUser, can, getEffectiveAdminRole } from "@/lib/server-auth";
import { canReviewContributions, contributionApiError, verifyContributionOrigin } from "@/lib/resources/contribution-access";
import { operationsReport } from "@/lib/resources/coverage";
import { acceptSourceChange, checkPublisher, recordManualCheck } from "@/lib/resources/health";
import { reviewIntake } from "@/lib/resources/intake";

const command = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("manual"), url: z.string().max(2048), id: z.uuid().optional(), note: z.string().trim().min(12).max(500) }),
  z.strictObject({ action: z.literal("check"), url: z.string().max(2048) }),
  z.strictObject({ action: z.literal("accept"), id: z.uuid(), note: z.string().trim().min(12).max(500) }),
  z.strictObject({ action: z.literal("preview"), rows: z.array(z.unknown()).min(1).max(25) }),
  z.strictObject({ action: z.literal("stage"), rows: z.array(z.unknown()).min(1).max(25), preview: z.string().regex(/^[a-f0-9]{64}$/) }),
]);

const denied = (signedIn: boolean) => apiError(signedIn ? 403 : 401, "LIBRARY_ACCESS", "This operation requires a global editorial role.");

export async function GET() {
  const actor = await getApiUser();
  if (!actor || !canReviewContributions(actor)) return denied(Boolean(actor));
  try {
    return apiSuccess(await operationsReport());
  } catch (error) {
    return contributionApiError(error);
  }
}

export async function POST(request: Request) {
  const actor = await getApiUser();
  if (!actor || !canReviewContributions(actor)) return denied(Boolean(actor));
  const guard = verifyContributionOrigin(request) ?? enforceAdminMutation(request, actor, 30);
  if (guard) return guard;
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const parsed = command.safeParse(body.value);
  if (!parsed.success) return apiError(422, "INVALID_COMMAND", "Check the input, row limit and review notes.");
  const input = parsed.data;
  try {
    if (input.action === "check") return apiSuccess(await checkPublisher(actor.id, input.url));
    if (input.action === "manual") {
      await recordManualCheck(actor.id, input.url, input.note, input.id);
      return apiSuccess({ accepted: true });
    }
    if (input.action === "accept") {
      await acceptSourceChange(actor.id, input.id, input.note);
      return apiSuccess({ accepted: true });
    }
    if (!can(getEffectiveAdminRole(actor), "data.import")) return denied(true);
    return apiSuccess(await reviewIntake(input.rows, actor.id, input.action === "stage" ? input.preview : undefined));
  } catch (error) {
    return contributionApiError(error);
  }
}
