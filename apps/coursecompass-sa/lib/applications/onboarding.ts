import { redirect } from "next/navigation";
import { getApplicationProfile } from "./profile-store";
import { profileIssues } from "./model";
export async function requireApplicationProfile(ownerId: string, returnTo: string) {
  const saved = await getApplicationProfile(ownerId);
  if (!saved?.completedAt || profileIssues(saved.profile).length) redirect(`/application-profile?returnTo=${encodeURIComponent(returnTo)}`);
  return saved!;
}
