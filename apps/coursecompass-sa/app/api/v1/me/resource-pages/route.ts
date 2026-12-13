import { getApiUser } from "@/lib/server-auth";
import { apiError, apiSuccess } from "@/lib/api-response";
import { contributionApiError } from "@/lib/resources/contribution-access";
import { resourceContributionsEnabled } from "@/lib/resources/contributions";
import { headerBytes, maxPages, pageBytes, pageMediaType } from "@/lib/resources/page-format";
import { stageDocument, uploadDetails, uploadsEnabled } from "@/lib/resources/documents";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") !== "same-origin") {
    return apiError(403, "ORIGIN", "Upload from the contribution page.");
  }
  const owner = await getApiUser();
  if (!owner) return apiError(401, "SIGN_IN", "Sign in to share your work.");
  if (!resourceContributionsEnabled() || !uploadsEnabled()) return apiError(503, "PAUSED", "PDF contributions are paused.");
  if (request.headers.get("content-type") !== pageMediaType) return apiError(415, "FORMAT", "Only rebuilt page copies are accepted.");
  const size = Number(request.headers.get("content-length"));
  if (!request.body || !Number.isSafeInteger(size) || size <= headerBytes || size > headerBytes + maxPages * pageBytes ||
    (size - headerBytes) % pageBytes) return apiError(413, "SIZE", "Choose 1 to 8 complete pages.");
  try {
    const bytes = new Uint8Array(size);
    const reader = request.body.getReader();
    let offset = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (chunk.value.length > size - offset) {
        await reader.cancel();
        return apiError(413, "SIZE", "Page data exceeded the upload size.");
      }
      bytes.set(chunk.value, offset);
      offset += chunk.value.length;
    }
    if (size !== offset) return apiError(400, "TRUNCATED", "Upload interrupted. Try again.");
    let metadata;
    try { metadata = JSON.parse(new TextDecoder().decode(bytes.subarray(0, headerBytes))); }
    catch { return apiError(422, "HEADER", "Check the page details."); }
    const parsed = uploadDetails.safeParse(metadata);
    if (!parsed.success) return apiError(422, "DETAILS", "Check the sharing declaration, title, summary, level, subject and language.");
    return apiSuccess(await stageDocument(owner.id, parsed.data, bytes.subarray(headerBytes)));
  } catch (error) {
    return contributionApiError(error);
  }
}
