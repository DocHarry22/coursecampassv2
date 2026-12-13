import Link from "next/link";
import {catalogueAccess} from "@/lib/access/catalogue";
import {getFeatureAccess,planInfo} from "@/lib/access/policy";
import {releaseText} from "@/lib/access/directory";
import {trayForPage} from "@/lib/catalogue/comparison-server";
import {FeatureGate} from "@/app/components/access/FeatureGate";
import {Tray} from "../Tray";
import {Report} from "./Report";
import "../compare.css";
import "./report.css";
export const dynamic="force-dynamic";
export const metadata={title:"Download comparisons",robots:{index:false,follow:false}};
export default async function Page(){
  const access=await catalogueAccess(),d=getFeatureAccess(access,"comparison_pack");
  const tray=d.allowed?await trayForPage().catch(()=>null):null;
  return <div className="cp" data-decision={d.reason}><div className="cp-shell">
    <nav aria-label="Report links"><Link href="/product?goal=apply">Application tools</Link><Link href="/compare/courses">Course comparison</Link><Link href="/funding/plan">Free budget</Link></nav>
    <header><span className="cp-kicker">{access.benefits.includes("comparison_pack")?"Account benefit":planInfo(d.minimumPlan).name} · {releaseText[d.status]}</span>
      <h1>Download comparisons</h1><p>Make a private, printable draft from two to four study options. Your amounts stay on this device.</p></header>
    {!d.allowed?<section className="cp-panel"><FeatureGate id="comparison_pack" access={access}/></section>:access.simulation?
      <p>Read-only plan preview. No private selections or downloads.</p>:!tray?
      <p role="alert">Could not check your options. <Link href="/compare/report">Try again</Link></p>:
      <Tray access={tray}><Report/></Tray>}
  </div></div>;
}
