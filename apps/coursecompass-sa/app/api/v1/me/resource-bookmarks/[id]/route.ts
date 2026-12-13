import { requireFeatureAccess } from "@/lib/access/server";
import { studyPacks } from "@/lib/resources/packs";
import { savePackProgress } from "@/lib/resources/bookmarks";
import { getD1 } from "@/db/runtime";
import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { getPublishedResource } from "@/lib/resources/published";
import { getApiAccountForRead, getApiUser } from "@/lib/server-auth";

export const runtime = "edge";

type Context = { params: Promise<{ id: string }> };

const validResourceId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const unavailable = () => apiError(503, "BOOKMARK_UNAVAILABLE", "Saved resources are temporarily unavailable. Try again.");

export async function GET(_request: Request, { params }: Context) {
  try {
    const owner = await getApiAccountForRead();
    if (!owner) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to use saved resources.");
    const { id } = await params;
    if (!await getPublishedResource(id)) return apiError(404, "RESOURCE_NOT_FOUND", "This resource is unavailable.");
    const existing = await getD1().prepare(
      "SELECT 1 FROM resource_bookmarks WHERE owner_id = ? AND resource_id = ?",
    ).bind(owner.id, id).first();
    return apiSuccess({ saved: Boolean(existing) });
  } catch {
    return unavailable();
  }
}

export async function PUT(request: Request, { params }: Context) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return apiError(403, "CROSS_SITE_REQUEST", "Open Course Compass to save a resource.");
  try {
    const owner = await getApiUser();
    if (!owner) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to save a resource.");
    const denied = await requireFeatureAccess(owner, "resource_library");
    if (denied) return denied;
    const { id } = await params;
    if (!await getPublishedResource(id)) return apiError(404, "RESOURCE_NOT_FOUND", "This resource is unavailable.");
    await getD1().prepare(
      `INSERT INTO resource_bookmarks (owner_id, resource_id, created_at) VALUES (?, ?, ?)
       ON CONFLICT (owner_id, resource_id) DO NOTHING`,
    ).bind(owner.id, id, new Date().toISOString()).run();
    return apiSuccess({ saved: true });
  } catch {
    return unavailable();
  }
}

export async function DELETE(request: Request, { params }: Context) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return apiError(403, "CROSS_SITE_REQUEST", "Open Course Compass to remove a resource.");
  try {
    const owner = await getApiUser();
    if (!owner) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to remove a saved resource.");
    const { id } = await params;
    if (id.length > 160 || !validResourceId.test(id)) return apiError(422, "INVALID_RESOURCE", "Choose a valid resource.");
    await getD1().prepare(
      "DELETE FROM resource_bookmarks WHERE owner_id = ? AND resource_id = ?",
    ).bind(owner.id, id).run();
    return apiSuccess({ saved: false });
  } catch {
    return unavailable();
  }
}

// Updating a pack also bookmarks its set. No owner or arbitrary checklist text is accepted.
export async function PATCH(request: Request, { params }: Context) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== new URL(request.url).origin)) {
    return apiError(403, "CROSS_SITE_REQUEST", "Open Course Compass to save a pack.");
  }
  try {
    const owner = await getApiUser();
    if (!owner) return apiError(401, "AUTHENTICATION_REQUIRED", "Sign in to save progress.");
    if (owner.preview) return apiError(403, "PREVIEW_READ_ONLY", "Preview is read-only.");
    const denied = await requireFeatureAccess(owner, "study_pack");
    if (denied) return denied;
    const input = await readJsonObject(request);
    if (!input.ok) return input.response;
    const { id } = await params;
    const resource = await getPublishedResource(id);
    const pack = resource && studyPacks(resource).find(p => p.selection.language === input.value.language);
    if (!pack) return apiError(404, "PACK_NOT_FOUND", "This pack is no longer listed. Choose another paper.");
    const { completed } = input.value;
    if (Object.keys(input.value).some(key => !["language", "completed"].includes(key))
        || !Array.isArray(completed) || completed.length > pack.steps.length
        || completed.length !== new Set(completed).size
        || completed.some(step => !pack.steps.some(s => s.id === step))) {
      return apiError(422, "INVALID_PROGRESS", "Choose steps from this pack.");
    }
    await savePackProgress(owner.id, id, pack.selection.language, completed);
    return apiSuccess({ saved: true });
  } catch {
    return unavailable();
  }
}
