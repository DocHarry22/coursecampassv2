import Link from "next/link";
import {Bell} from "lucide-react";
import {FeatureGate} from "@/app/components/access/FeatureGate";
import {catalogueAccess} from "@/lib/access/catalogue";
import {getApiAccountForRead} from "@/lib/server-auth";
import {getFeatureAccess,planInfo} from "@/lib/access/policy";
import {views,link,headings,type View} from "@/lib/alerts/model";
import {tag} from "@/lib/alerts/store";
import Alerts from "./Alerts";
import "./alerts.css";

export const dynamic="force-dynamic";
export const metadata={title:"Manage alerts",robots:{index:false,follow:false}};
export default async function Manage({searchParams}:{searchParams:Promise<{view?:string}>}){
  const raw=(await searchParams).view;
  const mode=typeof raw==="string"&&Object.hasOwn(views,raw)?raw as View:"inbox";
  const access=await catalogueAccess(),id=views[mode];
  const decision=getFeatureAccess(access,id);
  const user=decision.allowed?await getApiAccountForRead().catch(()=>null):null;
  const tabs=(Object.keys(views) as View[]).filter(v=>getFeatureAccess(access,views[v]).allowed);
  return <div className="alerts" data-view={mode} data-decision={decision.reason}>
    <header><strong><Bell size={17} aria-hidden/> {access.benefits.includes(id)?"Account benefit":planInfo(decision.minimumPlan).name} · In-app only</strong>
      <h1>{headings[mode]}</h1><p>Free funding checks are scheduled every six hours. Only matching open or closing windows produce alerts.</p>
      <p>Pro settings are in preview. Automatic Pro delivery is planned. Check official dates yourself.</p>
    </header>
    <nav aria-label="Alert views">{(Object.keys(views) as View[]).filter(v=>tabs.includes(v)||v===mode||v==="inbox").map(v=>
      <a key={v} href={link(v)} aria-current={mode===v?"page":undefined}>{v==="inbox"?"Inbox":headings[v]}</a>)}
      {tabs.length<5&&<a href="/product?q=alerts">Alert options</a>}</nav>
    {!decision.allowed?<section><FeatureGate id={id} access={access}/>
      {decision.reason==="AUTH_REQUIRED"&&!access.simulation&&<p><a href={"/signin-with-chatgpt?return_to="+encodeURIComponent(link(mode))}>Sign in to manage alerts</a></p>}
    </section>:user?<Alerts key={mode} mode={mode} owner={await tag(user.id)} tabs={tabs}/>:<p role="alert">Account unavailable. <a href={link(mode)}>Retry</a></p>}
    <footer><Link href="/bursaries">Free funding watches</Link><a href="/application-deadlines">Public dates</a><a href="/calendar">Application calendar</a></footer>
  </div>;
}
