import {notFound} from "next/navigation";
import {ShieldCheck} from "lucide-react";
import {getApiAccountForRead} from "@/lib/server-auth";
import {catalogueAccess} from "@/lib/access/catalogue";
import {getFeatureAccess,planInfo} from "@/lib/access/policy";
import {releaseText} from "@/lib/access/directory";
import {FeatureGate} from "@/app/components/access/FeatureGate";
import {screens,headings,type Screen,example,excluded,limits} from "@/lib/sharing/model";
import {Sharing,CopyView} from "../Sharing";
import "../sharing.css";
export const dynamic="force-dynamic";
export const metadata={title:"Private study plan review",robots:{index:false,follow:false,nocache:true},referrer:"no-referrer" as const};
const subtitles={
  create:"Choose what to show a parent or adviser. Check their exact view before you give permission.",
  manage:"You own the copies listed here. Stop future access at any time, even if your plan changes.",
  review:"Read the courses someone chose to show you. Your account alone can open these copies."
};
export default async function Page({params}:{params:Promise<{screen:string}>}){
  const screen=(await params).screen as Screen;
  if(!screens.includes(screen))notFound();
  const access=await catalogueAccess(),id=screen==="create"?"shared_study_plan":"account_data_controls";
  const d=getFeatureAccess(access,id),guest=d.reason==="AUTH_REQUIRED";
  // Initialise a signed-in recipient on their first private visit. Background
  // refreshes must never recreate an account that was closed in another tab.
  if(d.allowed&&!access.simulation)await getApiAccountForRead(true);
  return <div className="sr-page" data-decision={d.reason}><div className="sr-wrap">
    <header><span><ShieldCheck size={19} aria-hidden/>{access.benefits.includes(id)?"Account benefit":planInfo(d.minimumPlan).name} · {releaseText[d.status]}</span>
      <h1>{headings[screen]}</h1><p>{subtitles[screen]}</p></header>
    <nav aria-label="Plan sharing">{screens.map(s=><a key={s} aria-current={screen===s?"page":undefined} href={"/sharing/"+s}>{headings[s]}</a>)}</nav>
    {!d.allowed?<section className="sr-box">{guest&&!access.simulation?<><h2>Sign in to continue</h2><p>Use the account you want to review plans with.</p><a className="sr-action" target="_top" href={"/signin-with-chatgpt?return_to="+encodeURIComponent("/sharing/"+screen)}>Sign in to CourseCompass</a></>:<FeatureGate id={id} access={access}/>}</section>:
      access.simulation?<section className="sr-box"><h2>Fictional recipient view</h2><p>Read-only plan inspection. Private copies and review codes are unavailable here.</p><CopyView snapshot={example}/></section>:
      <Sharing key={screen} screen={screen}/>}
    <footer><strong>What stays private</strong><p>{excluded} {limits}</p>
      <a href="/dashboard?view=saved">Review my own shortlist free</a> · <a href="/account/plan#privacy">Account and privacy</a></footer>
  </div></div>;
}
