import {PolicyTools} from "../PolicyTools";
import {MarketingPage} from "@/app/components/public/MarketingPage";
export const metadata={ alternates: { canonical: "/product/affordability" },title:"Study costs, funding and residence support",description:"Build a free annual student budget and review the requirements for comparing course costs, funding and housing."};
export default function Affordability(){
  return <MarketingPage toolGuide eyebrow="AFFORDABILITY" title="What will you need to cover?"
    description="Use one academic year in rand. In this illustrative budget, R60,000 tuition plus R30,000 rent less R40,000 confirmed tuition aid leaves R50,000 uncovered."
    primary={{label:"Build a free budget",href:"/funding/plan"}} secondary={{label:"Find funding",href:"/bursaries"}}
    features={[
      {title:"Compare study costs",text:"Enter once-off charges once. R3,000 rent for ten months adds R30,000 in this example. Blank charges keep the total incomplete."},
      {title:"Compare funding",text:"Try two funding packages against the same costs. The planner caps grants at the covered charge and applies known limits. Check overlap terms with each provider."},
      {title:"Compare residence support",text:"Enter two housing quotes. Confirm eligibility, placement and funder recognition separately. A suitable residence may still have no place available."}
    ]} note="Figures stay on this page. A calculation cannot confirm admission, funding or a residence place.">
    <PolicyTools only={["funding_gap_estimate","funding_directory","individual_funding_fit","published_fee_estimates","total_cost_comparison","funding_comparison","residence_comparison","comparison_pack"]}/>
  </MarketingPage>;
}
