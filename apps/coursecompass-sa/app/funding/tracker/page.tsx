import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import { requireApplicationProfile } from "@/lib/applications/onboarding";
import { FundingTracker } from "./FundingTracker";
export const dynamic="force-dynamic";
export const metadata={title:"My funding applications",robots:{index:false,follow:false}};
async function ProtectedTracker(){const user=await requireAppUser("/funding/tracker");await requireApplicationProfile(user.id,"/funding/tracker");return <FundingTracker/>;}
export default function TrackerPage(){return <Suspense fallback={<section className="section-shell content-section" role="status">Opening your private funding tracker…</section>}><ProtectedTracker/></Suspense>;}
