import {notFound} from "next/navigation";
import {catalogueAccess} from "@/lib/access/catalogue";
import {getFeatureAccess,planInfo} from "@/lib/access/policy";
import {destination,releaseText} from "@/lib/access/directory";
import {learnerFeatures} from "@/lib/learner-features";
import {comparisonId} from "@/lib/catalogue/comparison";
import {comparisonOptions,trayForPage} from "@/lib/catalogue/comparison-server";
import {FeatureGate} from "@/app/components/access/FeatureGate";
import {Tray} from "../Tray";
import {Board} from "../Board";
import "../compare.css";

export const dynamic="force-dynamic";
export const metadata={title:"Compare study options",robots:{index:false,follow:false}};
export default async function ComparePage({params}:{params:Promise<{kind:string}>}){
  const {kind}=await params;
  if(kind!=="courses" && kind!=="intakes")notFound();
  const id=comparisonId(kind)!;
  const access=await catalogueAccess(), decision=getFeatureAccess(access,id);
  const tray=decision.allowed?await trayForPage():null;
  const data=tray?.[kind]?await comparisonOptions().catch(()=>null):null;
  const feature=learnerFeatures[id];
  const other=kind==="courses"?"intakes":"courses";
  return <div className="cp" data-decision={decision.reason} data-policy={access.policy.version}>
    <div className="cp-shell">
      <nav aria-label="Comparison tools"><a href="/product?goal=study&q=course+comparison">All comparisons</a>
        <a href="/courses">Check one course free</a>
        {tray?.[other] && <a href={destination(comparisonId(other)!)}>{learnerFeatures[comparisonId(other)!].title}</a>}
      </nav>
      <header><span className="cp-kicker">{access.benefits.includes(id)?"Account benefit":planInfo(decision.minimumPlan).name} · {releaseText[decision.status]}</span>
        <h1>{feature.title}</h1><p>{feature.description}</p>
      </header>
      {!decision.allowed?<section className="cp-panel">
        <FeatureGate id={id} access={access}/>
        <p>Enquiries do not unlock this tool. <a href="/aps-calculator">Compare APS methods free</a></p>
      </section>:!tray || !data?<div className="cp-panel" role="alert">We couldn’t load your choices. <a href={destination(id)}>Try again</a></div>:
        <Tray access={tray}><Board kind={kind} {...data}/></Tray>}
      <section className="cp-panel"><h2>Explore a different plan</h2><p>Try a hypothetical copy of your saved marks, review another route, or keep a private backup plan. Each tool has its own access.</p>
        <div className="cp-actions"><FeatureGate id="comparison_pack" access={access} compact/><FeatureGate id="subject_scenarios" access={access} compact/><FeatureGate id="pathway_alternatives" access={access} compact/><FeatureGate id="planning_scenarios" access={access} compact/></div>
      </section>
    </div>
  </div>;
}
