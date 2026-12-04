import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import { requireApplicationProfile } from "@/lib/applications/onboarding";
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

async function ProtectedDashboard() {
  const user = await requireAppUser("/dashboard");
  await requireApplicationProfile(user.id, "/dashboard");
  return <DashboardClient signedInUser={{ displayName: user.displayName, email: user.email, role: user.role, adminRole: user.adminRole }} />;
}

export default function DashboardPage() {
  return <Suspense fallback={<section className="section-shell dashboard-loading" role="status">Preparing your private dashboard…</section>}><ProtectedDashboard /></Suspense>;
}
