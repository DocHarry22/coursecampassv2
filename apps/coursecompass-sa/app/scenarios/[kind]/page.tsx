import {notFound} from "next/navigation";
import {catalogueAccess} from "@/lib/access/catalogue";
import {getFeatureAccess,planInfo} from "@/lib/access/policy";
import {destination,releaseText} from "@/lib/access/directory";
import {learnerFeatures} from "@/lib/learner-features";
import {scenarioId,scenarioTools,type ScenarioKind} from "@/lib/catalogue/scenario-tools";
import {selectOfferings} from "@/lib/catalogue/comparison-server";
import {FeatureGate} from "@/app/components/access/FeatureGate";
import {Workspace} from "../Workspace";
import "../../compare/compare.css";
import "../scenarios.css";

export const dynamic="force-dynamic";
export const metadata={title:"Marks and backup plans",robots:{index:false,follow:false}};
export default async function ScenarioPage({params,searchParams}:{params:Promise<{kind:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {kind}=await params,id=scenarioId(kind);
  if(!id)notFound();
  const access=await catalogueAccess(),decision=getFeatureAccess(access,id);
  const data=decision.allowed?await selectOfferings().catch(()=>null):null;
  const query=await searchParams, raw=query.offer;
  const initialIds=[...new Set(Array.isArray(raw)?raw:raw?[raw]:[])].filter(s=>s.length<=150).slice(0,4);
  const feature=learnerFeatures[id];
  const allowed={marks:getFeatureAccess(access,"subject_scenarios").allowed,routes:getFeatureAccess(access,"pathway_alternatives").allowed,plans:getFeatureAccess(access,"planning_scenarios").allowed};
  return <div className="cp sc" data-scenario={kind} data-scenario-page={kind} data-decision={decision.reason} data-policy={access.policy.version}>
    <div className="cp-shell">
      <nav aria-label="Study planning"><a href="/product?goal=study">All tools</a><a href="/aps-calculator">Check my APS free</a><a href="/courses">Browse courses free</a><a href="/dashboard?view=saved">My Free shortlist</a></nav>
      <header><span className="cp-kicker">{access.benefits.includes(id)?"Account benefit":planInfo(decision.minimumPlan).name} · {releaseText[decision.status]}</span>
        <h1>{feature.title}</h1><p>{feature.description}</p></header>
      {!decision.allowed?<section className="cp-panel"><FeatureGate id={id} access={access}/><p>Enquiries do not grant access. <a href="/career-matcher">Explore careers free</a></p></section>:
        !data?<section className="cp-panel" role="alert">We couldn’t load the study routes. <a href={destination(id)}>Try again</a></section>:
          <Workspace kind={kind as ScenarioKind} initialRows={data} initialIds={initialIds} allowed={allowed} preview={access.simulation}/>
      }
      <section className="cp-panel sc-next"><h2>Other planning tools</h2><p>Each tool checks its own access. Your original APS calculator and saved shortlist remain Free.</p>
        <div className="sc-related">{Object.entries(scenarioTools).filter(([key])=>key!==kind).map(([key,featureId])=><div key={key}><FeatureGate id={featureId} access={access}/></div>)}</div>
      </section>
    </div>
  </div>;
}
