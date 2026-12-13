import {features,type View} from "@/lib/funding/budget";
import {destination} from "@/lib/access/directory";
import {learnerFeatures} from "@/lib/learner-features";
import "./links.css";

export function LaunchLinks({views,course,programme,fund}:{views:View[];course?:string;programme?:string;fund?:string}){
  const hints=new URLSearchParams();
  if(course)hints.set("course",course);
  if(programme)hints.set("programme",programme);
  if(fund)hints.set("fund",fund);
  return <nav className="budget-links" aria-label="Affordability">
    {views.map(view=><a key={view} href={destination(features[view])+(hints.size?"?"+hints:"")}>
      {view==="budget"?"Build a free budget":learnerFeatures[features[view]].title}</a>)}
    {views.length<4&&<a href="/product?goal=funding&q=affordability">See comparison access</a>}
  </nav>;
}
