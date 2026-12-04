import { FundingPlan } from "./FundingPlan";
import { getFundingRecords } from "@/lib/funding/server";
import type { FundingView } from "@/lib/funding/model";
export const dynamic="force-dynamic";
export const metadata={title:"Study and residence funding gap"};
export default async function PlanPage(){let funds:FundingView[];try{funds=await getFundingRecords();}catch{funds=[];}return <FundingPlan funds={funds}/>;}
