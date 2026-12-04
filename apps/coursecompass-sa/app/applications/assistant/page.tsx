import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import { Assistant } from "./Assistant";
export const dynamic="force-dynamic";
export const metadata={title:"Application companion",robots:{index:false,follow:false}};
async function Protected(){await requireAppUser("/applications/assistant");return <Assistant/>;}
export default function Page(){return <Suspense fallback={<p>Loading your companion…</p>}><Protected/></Suspense>;}
