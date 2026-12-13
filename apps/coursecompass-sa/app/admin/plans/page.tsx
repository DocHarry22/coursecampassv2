import {notFound} from "next/navigation";
import {requireAppUser,can,getEffectiveAdminRole} from "@/lib/server-auth";
import {workspace} from "@/lib/access/revisions";
import {Matrix} from "./Matrix";
import "./plans.css";
export const dynamic="force-dynamic";
export const metadata={title:"Plans & features",robots:{index:false,follow:false}};
export default async function Plans(){
  const role=getEffectiveAdminRole(await requireAppUser("/admin/plans"));
  if(!can(role,"plans.view"))notFound();
  const state=await workspace().catch(()=>null);
  if(!state)return <section className="pa-wrap" role="alert"><h2>Plans could not be loaded</h2>
    <a className="pa-link" href="/admin/plans">Retry</a></section>;
  return <Matrix initial={state} rights={{edit:can(role,"plans.edit"),test:can(role,"plans.preview"),
    publish:can(role,"plans.publish"),restore:can(role,"plans.restore")}}/>;
}
