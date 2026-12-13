import { FeatureSection } from "@/app/components/access/FeatureSection";
import Link from "next/link";
import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import { requireApplicationProfile } from "@/lib/applications/onboarding";
import { GuidedApplications } from "@/app/components/applications/GuidedApplications";
export const dynamic="force-dynamic";
export const metadata={title:"My guided applications",robots:{index:false,follow:false}};
async function ProtectedApplications(){const u=await requireAppUser("/applications");await requireApplicationProfile(u.id,"/applications");return <div className="guided-page"><div className="section-shell guided-shell"><Link href="/dashboard">Back to dashboard</Link><h1>My applications</h1><GuidedApplications/><FeatureSection id="application_timeline"/><p><Link href="/dashboard">Earlier course planning records</Link> · <Link href="/funding/tracker">Funding awards and residence tracker</Link></p></div></div>;}
export default function ApplicationsPage(){return <Suspense fallback={<p className="section-shell content-section" role="status">Opening your private applications…</p>}><ProtectedApplications/></Suspense>;}
