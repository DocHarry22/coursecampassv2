import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import { FundingTracker } from "./FundingTracker";
export const dynamic="force-dynamic";
export const metadata={title:"My funding applications",robots:{index:false,follow:false}};
async function ProtectedTracker(){await requireAppUser("/funding/tracker");return <FundingTracker/>;}
export default function TrackerPage(){return <Suspense fallback={<section className="section-shell content-section" role="status">Opening your private funding tracker…</section>}><ProtectedTracker/></Suspense>;}
