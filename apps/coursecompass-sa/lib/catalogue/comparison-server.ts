import {getD1} from "@/db/runtime";
import {getApiAccountForRead} from "@/lib/server-auth";
import {getFeatureAccess} from "@/lib/access/policy";
import {digest} from "@/lib/applications/assisted/crypto";
import {catalogueAccess} from "@/lib/access/catalogue";
import {getPublishedOfferings} from "./server";
import {scopeIssue, type Choice, type TrayAccess} from "./comparison";
import {offeringSchema} from "./model";
import {studyRoutes} from "./study-routes";
import pilot from "./pilot.json";
import expansion from "./gauteng-engineering.json";

const reviewed = new Map([...pilot,...expansion,...studyRoutes].map(raw=>{
  const row=offeringSchema.parse(raw);
  return [row.id,row] as const;
}));
export async function trayForPage():Promise<TrayAccess|null>{
  try {
    const access=await catalogueAccess();
    const courses=getFeatureAccess(access,"course_comparison").allowed;
    const intakes=getFeatureAccess(access,"intake_comparison").allowed;
    if (!courses && !intakes) return null;
    const user=await getApiAccountForRead(false);
    if(!user)return null;
    return {courses,intakes,storageKey:user.preview?null:"cc-comparison:"+await digest(user.id)};
  } catch {return null;}
}
export async function comparisonOptions() {
  const account=await getApiAccountForRead(false);
  if(!account) throw Error("Account unavailable");
  const rows=await getPublishedOfferings();
  const options:Choice[]=rows.map(({id,name,institutionId,institutionName,campus,studyMode,intakeYear})=>
    ({id,name,institutionId,institutionName,campus,studyMode,intakeYear}));
  if(account.preview) return {options,saved:options.slice(0,2).map(r=>r.id)};
  const favourites=await getD1().prepare("SELECT item_id FROM favourites WHERE user_email=? AND item_type='programme' ORDER BY created_at DESC LIMIT 100")
    .bind(account.email).all<{item_id:string}>();
  const saved=favourites.results.flatMap(({item_id})=>{
    const aliases=rows.filter(r=>r.programmeId===item_id);
    const match=rows.find(r=>r.id===item_id)??(aliases.length===1?aliases[0]:null);
    return match?[match.id]:[];
  });
  return {options,saved};
}
export async function selectOfferings(ids?:string[]){
  const rows=await getPublishedOfferings();
  return (ids??rows.map(row=>row.id)).flatMap(id=>{
    const offering=rows.find(row=>row.id===id);
    return offering?[{offering,hold:scopeIssue(offering,reviewed.get(id))}]:[];
  });
}
