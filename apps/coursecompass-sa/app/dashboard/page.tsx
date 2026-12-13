import {availableViews} from "@/lib/funding/budget-server";
import {Tray} from "@/app/compare/Tray";
import {trayForPage} from "@/lib/catalogue/comparison-server";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { requireAppUser } from "@/lib/server-auth";
import { requireApplicationProfile } from "@/lib/applications/onboarding";
import {toolAction} from "@/lib/access/tool-actions";
import {releaseText} from "@/lib/access/directory";
import {learnerFeatures} from "@/lib/learner-features";
import {getUserEntitlements} from "@/lib/access/server";
import {getFeatureAccess,ids,planInfo} from "@/lib/access/policy";
import { DashboardClient } from "./DashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Student dashboard",
  description: "Plan courses, compare APS scores, track applications and discover South African study opportunities.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Course Compass student dashboard",
    description: "Your study path, made clearer — courses, APS, funding and opportunities in one place.",
    images: [{ url: "/og-dashboard.png", width: 1660, height: 945, alt: "Course Compass student dashboard overview" }],
  },
};

export default async function DashboardPage({searchParams}:{searchParams:Promise<{view?:string}>}) {
  // Vinext's redirect probe may omit searchParams before the page is rendered.
  const view = (await searchParams).view ?? (await headers()).get("x-cc-dashboard-view");
  const returnTo=view&&["profiles","applications","account","saved"].includes(view)?"/dashboard?view="+view:"/dashboard";
  const user = await requireAppUser(returnTo);
  await requireApplicationProfile(user.id, returnTo);
  const a=await getUserEntitlements(user);
  const previews=ids.filter(id=>a.policy.rules[id].status==="preview" && getFeatureAccess(a,id).allowed);
  const scenarioTools=(["subject_scenarios","pathway_alternatives","planning_scenarios"] as const).map(id=>{
    const action=toolAction(a,id),title=learnerFeatures[id].title;
    return {id,title,href:action.action==="open"?action.href!:"/product?q="+encodeURIComponent(title.toLowerCase()),
      accessLabel:action.action==="open"?"Included":action.action==="locked"?planInfo(action.minimumPlan).name+" access required":action.action==="retry"?"Recheck access":releaseText[action.status]};
  });
  return <Tray access={await trayForPage()}><DashboardClient views={await availableViews()} scenarioTools={scenarioTools} revision={a.policy.version} planSummary={planInfo(a.plan).name+" · "+(a.degraded?"Recheck access":previews.length+(previews.length===1?" limited preview":" limited previews"))} signedInUser={{ displayName: user.displayName, email: user.email, role: user.role, adminRole: user.adminRole }} /></Tray>;
}
