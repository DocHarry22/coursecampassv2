import { Suspense } from "react";
import { requireAppUser } from "@/lib/server-auth";
import {clientAccess,getUserEntitlements} from "@/lib/access/server";
import {PracticeDesk} from "./PracticeDesk";
import "./practice.css";
import { Assistant } from "./Assistant";
export const dynamic="force-dynamic";
export const metadata={title:"Application companion",robots:{index:false,follow:false}};
type Props={searchParams:Promise<{view?:string;pair?:string}>};
export default async function Page({searchParams}:Props){
  const {view,pair}=await searchParams;
  if(view==="mobile"||view==="pair"){
    const requested=view==="pair"&&pair&&/^[a-f0-9-]{36}$/.test(pair)?pair:"";
    const u=await requireAppUser("/applications/assistant?view="+view+(requested?"&pair="+requested:""));
    return <PracticeDesk key={view+requested} mobile={view==="mobile"} requested={requested} access={{...clientAccess(await getUserEntitlements(u)),simulation:!!u.preview}}/>;
  }
  const u=await requireAppUser("/applications/assistant"+(view==="pdf"||view==="readiness"?"?view="+view:""));
  return <Suspense fallback={<p>Loading your companion…</p>}><Assistant access={{...clientAccess(await getUserEntitlements(u)),simulation:!!u.preview}}/></Suspense>;}
