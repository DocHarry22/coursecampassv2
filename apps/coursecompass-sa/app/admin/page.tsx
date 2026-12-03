import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPageShell } from "./AdminPageShell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "CourseCompass administration", robots: { index: false, follow: false } };

export default function AdminPage() {
  return <Suspense fallback={<section className="section-shell dashboard-loading" role="status">Checking administrator access…</section>}><AdminPageShell returnTo="/admin" /></Suspense>;
}

