import {notFound} from "next/navigation";
import {PlannerPage,type Hints} from "../PlannerPage";
export const dynamic="force-dynamic";
export const metadata={title:"Compare study costs and funding",robots:{index:false,follow:false}};
export default async function Compare({params,searchParams}:{params:Promise<{kind:string}>;searchParams:Promise<Hints>}){
  const {kind}=await params;
  if(kind!=="costs"&&kind!=="funding"&&kind!=="residence")notFound();
  return <PlannerPage view={kind} hints={await searchParams}/>;
}
