import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAppUser } from "@/lib/server-auth";
import { applicationPath, selectionSchema } from "@/lib/applications/model";
import { requireApplicationProfile } from "@/lib/applications/onboarding";
import { resolveGuidedTarget } from "@/lib/applications/targets";
import { GuidedApplication } from "./GuidedApplication";
export const dynamic="force-dynamic";
export const metadata={title:"Guided application",robots:{index:false,follow:false}};
type Props={searchParams:Promise<{type?:string;id?:string;windowId?:string}>};
async function ProtectedApplication({searchParams}:Props) {
  const p=selectionSchema.safeParse(await searchParams);if(!p.success)notFound();
  const path=applicationPath(p.data),user=await requireAppUser(path),target=await resolveGuidedTarget(p.data);if(!target)notFound();
  const saved=await requireApplicationProfile(user.id,applicationPath(target.selection));return <GuidedApplication target={target} profile={saved.profile}/>;
}
export default function ApplyPage(props:Props){return <Suspense fallback={<p className="section-shell content-section" role="status">Preparing your application guide…</p>}><ProtectedApplication {...props}/></Suspense>;}
