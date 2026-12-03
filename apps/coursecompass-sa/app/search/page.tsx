import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import { SearchClient } from "./SearchClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search courses",
  description: "Search South African courses with APS, location, study mode, fee and deadline filters.",
  robots: { index: false, follow: false },
};

async function ProtectedSearch() {
  const user = await requireAppUser("/search");
  return <SearchClient signedInUser={{ displayName: user.displayName, email: user.email, role: user.role }} />;
}

export default function SearchPage() {
  return <Suspense fallback={<div className="cc-dashboard"><div className="cc-loading" role="status"><span /><span /><span /><p>Preparing search…</p></div></div>}><ProtectedSearch /></Suspense>;
}
