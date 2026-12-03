import type { Metadata } from "next";
import { Suspense } from "react";
import { CoursesClient } from "./CoursesClient";

export const metadata: Metadata = {
  title: "Explore courses",
  description: "Browse South African degree programmes, diplomas, short courses and certifications with planning filters.",
  robots: { index: false, follow: false },
};

export default function CoursesPage() {
  return <Suspense fallback={<div className="cc-dashboard"><div className="cc-loading" role="status"><span /><span /><span /><p>Preparing the course catalogue…</p></div></div>}><CoursesClient signedInUser={{ displayName: "Guest", email: "", role: "learner" }} /></Suspense>;
}
