import { requireAppUser } from "@/lib/server-auth";
import { safeReturnPath } from "@/lib/applications/model";
import { ApplicationProfileForm } from "./ApplicationProfileForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "My application profile", robots: { index: false, follow: false } };

export default async function ApplicationProfilePage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const returnTo = safeReturnPath((await searchParams).returnTo);
  const user = await requireAppUser(`/application-profile?returnTo=${encodeURIComponent(returnTo)}`);
  return <ApplicationProfileForm contactEmail={user.email} returnTo={returnTo} />;
}
