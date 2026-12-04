import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import { safeReturnPath } from "@/lib/applications/model";
import { ApplicationProfileForm } from "./ApplicationProfileForm";
export const dynamic = "force-dynamic";
export const metadata = { title: "My application profile", robots: { index:false,follow:false } };
async function ProtectedProfile({searchParams}:{searchParams:Promise<{returnTo?:string}>}) {
  const returnTo=safeReturnPath((await searchParams).returnTo), user=await requireAppUser(`/application-profile?returnTo=${encodeURIComponent(returnTo)}`);
  return <ApplicationProfileForm contactEmail={user.email} returnTo={returnTo}/>;
}
export default function ApplicationProfilePage(props:{searchParams:Promise<{returnTo?:string}>}) { return <Suspense fallback={<p className="section-shell content-section" role="status">Opening your private application profile…</p>}><ProtectedProfile {...props}/></Suspense>; }
