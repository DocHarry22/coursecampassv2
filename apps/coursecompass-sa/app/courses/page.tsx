import {availableViews} from "@/lib/funding/budget-server";
import {Tray} from "@/app/compare/Tray";
import {trayForPage} from "@/lib/catalogue/comparison-server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CoursesClient } from "./CoursesClient";

export const metadata: Metadata = { alternates: { canonical: "/courses" },
  title: "Explore courses",
  description: "Filter published South African routes by provider, field, campus and intake.",
};

export default async function CoursesPage() {
  return <Tray access={await trayForPage()}><Suspense fallback={<div className="cc-dashboard"><div className="cc-loading" role="status"><span /><span /><span /><p>Preparing the course catalogue…</p></div></div>}><CoursesClient views={await availableViews()} signedInUser={{ displayName: "Guest", email: "", role: "learner" }} /></Suspense></Tray>;
}
