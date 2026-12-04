import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import { fundingAdminAllowed } from "@/lib/funding/admin";
import { FundingAdmin } from "./FundingAdmin";
export const dynamic="force-dynamic";
export const metadata={title:"Funding source review",robots:{index:false,follow:false}};
async function Protected(){const u=await requireAppUser("/admin/funding");if(!fundingAdminAllowed(u))return <section className="section-shell content-section"><h1>Funding administration access required</h1><p>This page requires global content administration permissions.</p></section>;return <FundingAdmin/>;}
export default function Page(){return <Suspense fallback={<p role="status">Checking funding administration access…</p>}><Protected/></Suspense>;}
