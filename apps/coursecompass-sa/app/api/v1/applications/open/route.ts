import { apiError } from "@/lib/api-response";
import { chatGPTSignInPath } from "@/app/chatgpt-auth";
import { getOptionalAppUser } from "@/lib/server-auth";
import { applicationPath, profileIssues, selectionSchema } from "@/lib/applications/model";
import { getApplicationProfile } from "@/lib/applications/profile-store";
import { resolveGuidedTarget } from "@/lib/applications/targets";
export const runtime = "edge";

/** A document redirect avoids streaming a private-profile redirect through RSC.
 * The canonical guide, profile, account policies and storage remain unchanged. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const selection = selectionSchema.safeParse(Object.fromEntries(url.searchParams));
  if (!selection.success) return apiError(422, "INVALID_SELECTION", "Choose a course or funding option before opening guidance.");
  const redirect = (path: string) => new Response(null, { status: 303, headers: { Location: new URL(path, url.origin).href, "Cache-Control": "private, no-store, max-age=0" } });
  const user = await getOptionalAppUser();
  if (!user) return redirect(chatGPTSignInPath(`${url.pathname}${url.search}`));
  if (user.status === "suspended") return redirect("/login?status=suspended");
  const target = await resolveGuidedTarget(selection.data);
  if (!target) return apiError(404, "TARGET_NOT_FOUND", "This study option could not be found.");
  const path = applicationPath(target.selection);
  try {
    const saved = await getApplicationProfile(user.id);
    return redirect(saved?.completedAt && !profileIssues(saved.profile).length ? path : `/application-profile?returnTo=${encodeURIComponent(path)}`);
  } catch {
    return new Response("Your private application profile is temporarily unavailable. Return to the course and try again.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });
  }
}
