import { z } from "zod";
import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { getApiAccountForRead, getApiUser } from "@/lib/server-auth";
import { contributionApiError, verifyContributionOrigin } from "@/lib/resources/contribution-access";
import { contributionFieldsSchema, contributionIdSchema, revisionSchema } from "@/lib/resources/contribution-fields";
import { accountContributions, ownerContribution, ownerContributionHistory, saveContribution, withdrawContribution } from "@/lib/resources/contributions";

export const runtime = "edge";

const command = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.enum(["save", "submit"]), id: contributionIdSchema.optional(), revision: revisionSchema.optional(),
    attested: z.literal(true), fields: contributionFieldsSchema,
  }),
  z.strictObject({ action: z.literal("withdraw"), id: contributionIdSchema, revision: revisionSchema }),
]);

const signIn = () => apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to manage your contributions.");

export async function GET(request: Request) {
  try {
    const owner = await getApiAccountForRead();
    if (!owner) return signIn();
    const id = new URL(request.url).searchParams.get("id");
    if (id === null) return apiSuccess(await accountContributions(owner.id));
    if (!contributionIdSchema.safeParse(id).success) return apiError(404, "CONTRIBUTION_NOT_FOUND", "This contribution is not available.");
    const contribution = await ownerContribution(owner.id, id);
    if (!contribution) return apiError(404, "CONTRIBUTION_NOT_FOUND", "This contribution is not available.");
    return apiSuccess({ contribution, history: await ownerContributionHistory(owner.id, id) });
  } catch (error) {
    return contributionApiError(error);
  }
}

export async function POST(request: Request) {
  const originError = verifyContributionOrigin(request);
  if (originError) return originError;
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!/^application\/json(?:\s*;|$)/.test(contentType)) {
    return apiError(415, "PDF_UPLOAD_UNAVAILABLE", "This form accepts links and text. Use Share a study PDF for page copies.");
  }
  try {
    const owner = await getApiUser();
    if (!owner) return signIn();
    const body = await readJsonObject(request);
    if (!body.ok) return body.response;
    const parsed = command.safeParse(body.value);
    if (!parsed.success) {
      return apiError(422, "INVALID_CONTRIBUTION", "Check the contribution details and confirm the pilot declaration before saving.");
    }
    const input = parsed.data;
    if (input.action === "withdraw") return apiSuccess(await withdrawContribution(owner.id, input.id, input.revision));
    if (input.revision !== undefined && !input.id) return apiError(422, "INVALID_CONTRIBUTION", "Choose a contribution to update.");
    return apiSuccess(await saveContribution(owner.id, {
      id: input.id ?? crypto.randomUUID(), revision: input.revision, fields: input.fields, submit: input.action === "submit",
    }));
  } catch (error) {
    return contributionApiError(error);
  }
}
