import Link from "next/link";
import { catalogueAccess } from "@/lib/access/catalogue";
import { ChevronDown } from "lucide-react";
import { destination, releaseText } from "@/lib/access/directory";
import { getFeatureAccess, planInfo } from "@/lib/access/policy";
import { learnerFeatures } from "@/lib/learner-features";
import { getPublishedOfferings } from "@/lib/catalogue/server";
import { catalogueCounts, discoveryRow, fieldLabel } from "@/lib/catalogue/discovery";
import { StudySearch } from "./StudySearch";
import "./study-routes.css";

const interests = [
  ["health-sciences","I want to care for patients","Check English, Mathematics and Life Sciences for nursing. If you took Physical Sciences, compare physiotherapy and diagnostic radiography."],
  ["artisan-trades","I like making and repairing things","Start with Mathematics and Science. Compare welding and boilermaking. Ask how the workshop, workplace placement and trade test fit together."],
  ["education","I enjoy helping children learn","Check the English requirement. Choose Foundation Phase for Grades R to 3 or Intermediate Phase for Grades 4 to 6."],
  ["business-and-management","I want to run a business","Compare English and Mathematics levels for business management, marketing and economics. The Maths threshold varies by specialisation."]
] as const;

export async function StudyRoutes({guide=false,access:resolved,expanded=false}:{guide?:boolean;access?:Awaited<ReturnType<typeof catalogueAccess>>;expanded?:boolean}) {
  const access = resolved ?? await catalogueAccess();
  const decision = getFeatureAccess(access,"course_catalogue");
  if (!decision.allowed) return <p className="section-shell"><Link href="/pricing#feature-course_catalogue">Check catalogue availability</Link></p>;
  const offerings = await getPublishedOfferings().catch(()=>null);
  const rows = (offerings??[]).map(discoveryRow);
  const counts = catalogueCounts(rows);

  const tools = (["institution_directory","career_explorer","career_interest_match","learner_guides"] as const)
    .filter(id=>getFeatureAccess(access,id).allowed);
  const panel = <section id={guide?"study-routes":undefined} className="study-routes" aria-label="Find a study route">
    <div className="section-shell">
      <div className="study-intro">
        <div>
          <span className="study-eyebrow">{releaseText[decision.status]} · {planInfo(decision.minimumPlan).name} · {access.simulation?"Read-only preview":access.signedIn?"Available on your plan":"Browse as a guest"}</span>
          <h2>{guide?"From an interest to a course":"Search by course or campus"}</h2>
          {offerings ? <>
            <p className="study-summary"><strong>{counts.total} published offerings</strong> across {counts.providers.length} providers and {counts.fields.length} fields. {counts.open} open when checked.</p>
            <p>Each listing covers one programme, campus, study mode and intake. Directory entries and career examples are separate. Check application dates before planning.</p>
            <details className="study-coverage"><summary>Explore catalogue coverage</summary>
              <div>{([["Providers",counts.providers],["Provinces",counts.provinces],["Qualifications",counts.qualifications],["Campuses",counts.campuses],["Intakes",counts.intakes]] as const).map(([key,values])=>
                <div key={key}><strong>{key}</strong><ul>{values.map(([v,n])=><li key={v}>{key==="Qualifications"?fieldLabel(v):v} ({n})</li>)}</ul></div>)}</div>
            </details>
          </> : <p role="alert">Coverage is temporarily unavailable. <a href={guide?"/product/career-guidance#study-routes":"/product"}>Retry catalogue</a></p>}
        </div>
        {offerings && <StudySearch rows={rows} />}
      </div>
      <div className="study-fields">{counts.fields.map(([field,n])=><Link key={field} href={"/courses?field="+encodeURIComponent(field)}>{fieldLabel(field)} <b>{n}</b></Link>)}</div>
      <div className="study-paths" id="route-advice">
        <div><h2>{guide?"What interests you?":"Start with an interest"}</h2><p>Use these subjects as a starting point. Check the exact rules for each intake.</p>
          {!guide && <Link href="/product/career-guidance#study-routes">Pathway guide</Link>}
        </div>
        <div>{interests.map(([field,prompt,advice])=>{
          const options = (offerings??[]).filter(row=>row.studyField===field);
          if (!options.length) return null;
          return <details key={field}><summary>{prompt}</summary><p>{advice}</p>
            <ul>{options.map(row=><li key={row.id}><Link href={"/courses/"+row.id}>{row.name}</Link> · <a href={row.officialCourseUrl} target="_blank" rel="noreferrer">Provider source for {row.officialProgrammeCode??row.name}</a></li>)}</ul>
            <Link href={"/courses?field="+field}>Browse {fieldLabel(field).toLowerCase()} routes</Link>
          </details>;
        })}</div>
      </div>
      {guide && <div className="study-gap"><h3>Can’t find your course?</h3>
        <p>Clear the province or campus first. If there’s still no match, check the qualification, entry subjects and intake in the provider’s own material. Ask about the teaching venue, workplace requirements, fees and closing date separately.</p>
        <p>For a practical route, check the <a href="https://ncrtvet.com/">Northern Cape Rural TVET programme list</a>. For a degree, compare the <a href="https://drupalwebprod-files.up.ac.za/Public/2026-03/UP_DESA_Application%20requirements%20tables_2027_web.pdf?VersionId=vw30gCBk2BMAXzOhFSBflmkFOHOMFOoa">UP 2027 subject tables</a>. For another provider, try the <Link href="/resources">prospectus library</Link>. A directory profile alone cannot confirm a course.</p>
      </div>}
      <nav aria-label="Free study tools" className="route-tool-links">
        <Link href={destination("course_catalogue")}>Browse all courses</Link>
        {tools.map(id=><Link key={id} href={destination(id)}>{learnerFeatures[id].title}</Link>)}
      </nav>
    </div>
  </section>;
  if (guide) return panel;
  return <details className="study-disclosure" id="study-routes" open={expanded || undefined}>
    <summary><strong>Find a study route</strong>
      <span>{offerings ? counts.total+" published offerings across "+counts.providers.length+" providers" : "Check catalogue availability"}</span>
      <ChevronDown aria-hidden size={20}/></summary>
    {panel}
  </details>;
}
