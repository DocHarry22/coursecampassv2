import Link from "next/link";
import {FeatureGate} from "@/app/components/access/FeatureGate";
import {learnerFeatures} from "@/lib/learner-features";
import {budgetAccess} from "@/lib/funding/budget-server";
import {features,type View} from "@/lib/funding/budget";
import {FundingPlan} from "./FundingPlan";
import "./budget.css";

export type Hints={course?:string;fund?:string;programme?:string};
export async function PlannerPage({view,hints}:{view:View;hints:Hints}){
  const {access,decision,data}=await budgetAccess(view);
  const id=features[view];
  const matches=data?.courses?.filter(c=>hints?.course?c.id===hints.course:c.programmeId===hints?.programme);
  const course=matches?.length===1?matches[0]:undefined;
  const fund=data?.funds?.find(f=>f.id===hints?.fund);
  return <div className="budget" data-decision={decision.reason} data-policy={access.policy.version}>
    {data?<FundingPlan initial={data} course={course?.id} fund={fund?.id} missing={!!((hints?.course||hints?.programme)&&!course||hints?.fund&&!fund)}/>:
      <section className="bd-panel"><h1>{learnerFeatures[id].title}</h1>
        <FeatureGate id={id} access={access}/>
        <p>Enquiries do not activate comparisons. <Link href="/funding/plan">Build a free budget</Link></p>
        <a href="/product?goal=funding&q=affordability">See affordability tools</a>
      </section>}
  </div>;
}
