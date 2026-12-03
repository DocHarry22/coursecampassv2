import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPageShell } from "../AdminPageShell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "CourseCompass administration", robots: { index: false, follow: false } };

export default async function AdminSubPage({ params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.map(encodeURIComponent).join("/");
  const returnTo = `/admin/${path}`;
  return <Suspense fallback={<section className="section-shell dashboard-loading" role="status">Preparing administrator workspace…</section>}><AdminPageShell returnTo={returnTo} /></Suspense>;
}

