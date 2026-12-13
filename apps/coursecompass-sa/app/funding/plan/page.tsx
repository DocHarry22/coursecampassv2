import {PlannerPage,type Hints} from "./PlannerPage";
export const dynamic="force-dynamic";
export const metadata={ alternates: { canonical: "/funding/plan" },title:"Build a free study budget",description:"Estimate annual tuition, residence costs and the remaining funding gap. Keep loans and confirmed awards separate."};
export default async function PlanPage({searchParams}:{searchParams:Promise<Hints>}){
  return <PlannerPage view="budget" hints={await searchParams}/>;
}
