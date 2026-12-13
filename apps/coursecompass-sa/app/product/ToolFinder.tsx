"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Building2, Calculator, CalendarDays, ChartNoAxesColumn, ChevronDown, Columns2, MapPin,
  ClipboardCheck, Compass, FileText, GraduationCap, Heart, LayoutDashboard, LibraryBig,
  LockKeyhole, Search, ShieldCheck, Wallet, type LucideIcon } from "lucide-react";
import { learnerFeatures, type LearnerFeatureId as ID } from "@/lib/learner-features";
import { notes } from "@/lib/access/directory";
import { freeAlternative, type ToolAction } from "@/lib/access/tool-actions";
import { planInfo, tiers } from "@/lib/access/policy";
import { availability, clear, finderUrl, goals, guides, readFilters, visibleGroups, type Filters } from "./finder";

import { Study, type StudySummary } from "./Study";

export type Actions = Record<ID, ToolAction>;
const icons: Partial<Record<ID, LucideIcon>> = {
  course_comparison: Columns2, intake_comparison: MapPin,
  subject_scenarios: ChartNoAxesColumn, pathway_alternatives: Compass, planning_scenarios: Heart,
  aps_calculator: Calculator, course_catalogue: GraduationCap, funding_directory: Wallet,
  resource_library: LibraryBig, study_pack: ClipboardCheck, indicative_course_matches: ChartNoAxesColumn, career_interest_match: Compass,
  institution_directory: Building2, funding_gap_estimate: Calculator, official_deadlines: CalendarDays,
  manual_application_tracker: ClipboardCheck, saved_choices: Heart, practice_application: FileText,
  account_data_controls: ShieldCheck,
};
const quick: ID[] = ["aps_calculator", "course_catalogue", "funding_directory", "resource_library"];
const pastPapers = "/resources?collection=past-papers";

function Entry({ id, actions, simulation, dates }: { dates:number|null; id: ID; actions: Actions; simulation: boolean }) {
  const { action, status, minimumPlan, href, privateTool } = actions[id];
  const { title, description } = learnerFeatures[id];
  const plan = planInfo(minimumPlan).name;
  const alternative = freeAlternative(id);
  const scenario = ["subject_scenarios","pathway_alternatives","planning_scenarios"].includes(id);
  const comparison = id==="course_comparison" || id==="intake_comparison";
  const gate = action === "locked";
  const canLaunch = action === "open" || action === "signin";
  const isSignIn = action === "signin" || (gate && !!href);
  const state = action === "retry" ? "unavailable" : status;
  const guide = guides[id];

  return <div className="tf-entry" data-tool={id} data-decision={actions[id].reason} data-minimum={minimumPlan} data-release={status} data-action={action}>
    <div className="tf-meta"><span>{actions[id].unassigned?"Off catalogue":plan}</span><span data-state={state}>{availability[state]}</span>
      {actions[id].benefit && action==="open" && <span>Account benefit</span>}
      {privateTool && <span>{isSignIn ? "Sign-in required" : "Private"}</span>}
    </div>
    <h3>{title}</h3>
    <p>{description}</p>
    {id==="official_deadlines" && action==="open" && !!dates &&
      <p data-date-count={dates}><strong>{dates} verified {dates===1?"window":"windows"} · current or upcoming</strong></p>}
    {notes[id] && <p className="tf-note">{notes[id]}</p>}
    {gate && <p className="tf-lock"><LockKeyhole aria-hidden size={16} />Requires {plan} or an active benefit.</p>}
    {action === "retry" && <p role="status">We couldn’t verify access. Try again in a moment.</p>}
    {simulation && isSignIn && <p>Exit preview to sign in.</p>}
    <div className="tf-links">
      {canLaunch && href && !(simulation && isSignIn) &&
        <a className="tf-open" href={href} aria-label={(isSignIn ? "Sign in to open" : status === "preview" ? "Open preview" : "Open tool") + " · " + title}>
          {isSignIn ? "Sign in to open" : ["application_readiness_check","editable_pdf_drafts","reusable_preparation_packs","comparison_pack"].includes(id) ? title : status === "preview" ? "Open preview" : scenario ? title : "Open tool"}
        </a>}
      {id==="account_data_controls"&&action==="open"&&<Link prefetch={false} href="/sharing/manage">Manage or revoke shares</Link>}
      {id==="manual_application_tracker" && action==="open" && <a href="/calendar?view=tasks">Free manual tasks</a>}
      {id==="official_deadlines" && action==="open" && href &&
        <a href={href+"?category=tvet"}>Check TVET notices</a>}
      {guide && <a href={guide} aria-label={"Learn how · " + title}>Learn how</a>}
      {comparison && <Link prefetch={false} href="/courses">Check one course free</Link>}
      {(gate || (status === "preview" && action === "open")) && <a href={"/pricing#feature-" + id}>See plan details</a>}
      {gate && <>
        {href && !simulation && <a href={href}>Sign in to check access</a>}
        {!comparison && ["open","signin"].includes(actions[alternative].action) && !(simulation && actions[alternative].action==="signin") && actions[alternative].href && <a href={actions[alternative].href!}>{alternative==="funding_gap_estimate"?"Build a free budget":"Free alternative · "+learnerFeatures[alternative].title}</a>}
        {!simulation && minimumPlan!=="free" && <a href={"/contact?type=pricing&plan=" + minimumPlan}>Enquire about {plan}</a>}
      </>}
      {action === "retry" && <button type="button" onClick={() => location.reload()}>Retry</button>}
    </div>
  </div>;
}

function Choice({ label, value, options, onChange }: {
  label: string; value: string; options: Record<string, string>; onChange: (value: string) => void;
}) {
  return <label className="tf-choice"><span>{label}</span>
    <select value={value} onChange={event => onChange(event.target.value)}>
      {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select><ChevronDown size={17} aria-hidden />
  </label>;
}

export function ToolFinder({ routes, study, dates, actions, signedIn, simulation, degraded, initial, version }: {
  dates:number|null; routes:React.ReactNode; version:string; study:StudySummary | null;
  actions: Actions; signedIn: boolean; simulation: boolean; degraded: boolean; initial: Filters;
}) {
  const [filters, setFilters] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  const typing = useRef(false);
  const matches = visibleGroups(filters, actions);
  const count = matches.reduce((total, group) => total + group.ids.length, 0);
  const ids = matches.flatMap(group => group.ids);
  const breakdown = Object.entries(availability).flatMap(([state, label]) => {
    const total = ids.filter(id => (actions[id].action === "retry" ? "unavailable" : actions[id].status) === state).length;
    return total ? [total + " " + label.toLowerCase() + (state === "preview" && total > 1 ? "s" : "")] : [];
  }).join(" · ");
  const filtering = Object.values(filters).some(Boolean);
  const localSearch = filters.q.trim() && !readFilters(new URLSearchParams(filters)).q;

  useEffect(() => {
    function restore(event?: PageTransitionEvent | PopStateEvent) {
      if (event && "persisted" in event && event.persisted) { location.reload(); return; }
      typing.current = false;
      setFilters(readFilters(new URLSearchParams(location.search)));
    }
    // History traversal can restore an older document before the router hydrates.
    const frame = requestAnimationFrame(() => restore());
    window.addEventListener("popstate", restore);
    window.addEventListener("pageshow", restore);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", restore);
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  function change(patch: Partial<Filters>, search = false) {
    const next = { ...filters, ...patch };
    setFilters(next);
    const url = finderUrl(next);
    if (url !== location.pathname + location.search) {
      if (search && typing.current) history.replaceState(history.state, "", url);
      else history.pushState(history.state, "", url);
      typing.current = search;
    } else if (!search) typing.current = false;
  }
  function reset() {
    change(clear);
    input.current?.focus();
  }

  return <div data-policy={version}><div className="tf">
    <section className="tf-top" aria-labelledby="finder-heading">
      <div className="tf-shell">
        <div className="tf-title"><h1 id="finder-heading">What do you want to do today?</h1>
          {signedIn && <a href={simulation ? "/account/plan" : "/dashboard"}><LayoutDashboard aria-hidden size={18} />
            {simulation ? "Continue to My plan" : "Continue to my dashboard"}</a>}
        </div>
        <nav aria-label="Quick actions" className="tf-quick">
          {quick.map(id => {
            const Icon = icons[id]!;
            return actions[id].action === "open" && <a key={id} href={id === "resource_library" ? pastPapers : actions[id].href!}>
              <span><Icon size={23} aria-hidden /></span>{id === "resource_library" ? "Find past papers" : learnerFeatures[id].title}
            </a>;
          })}
        </nav>
      </div>
    </section>
  </div>
    {matches.some(group=>group.ids.includes("course_catalogue")) && actions.course_catalogue.action==="open" && routes}
    <div className="tf">
    <section className="tf-shell tf-body" aria-labelledby="all-tools">
      <div className="tf-heading"><h2 id="all-tools">All tools</h2>
        <a href="/product/how-it-works"><BookOpen size={17} aria-hidden />Learn how it works</a>
      </div>
      <div className="tf-controls" role="search" aria-label="Find a tool">
        <label className="tf-query"><span>Search tools</span><Search size={19} aria-hidden />
          <input ref={input} value={filters.q} type="search" maxLength={80} autoComplete="off"
            placeholder="Try APS, bursary or past papers" onBlur={() => { typing.current = false; }}
            onChange={event => change({ q: event.target.value }, true)} />
        </label>
        <Choice label="Goal" value={filters.goal} options={{ "": "All goals", ...goals }} onChange={goal => change({ goal })} />
        <Choice label="Minimum plan" value={filters.plan} options={{ "": "All plans", ...Object.fromEntries(tiers.map(t => [t, planInfo(t).name])) }} onChange={plan => change({ plan })} />
        <Choice label="Availability" value={filters.status} options={{ "": "All statuses", ...availability }} onChange={status => change({ status })} />
      </div>
      <div className="tf-summary"><span role="status">{count} {count === 1 ? "feature" : "features"} in {matches.length} {matches.length === 1 ? "task" : "tasks"}</span>
        <button type="button" disabled={!filtering} onClick={reset}>Clear filters</button>
      </div>
      {!!count && <p className="tf-local">{breakdown}. Access depends on your plan and active benefits.</p>}
      {localSearch && <p className="tf-local">This search stays on this page. Only recognised tool names and filters appear in the link.</p>}
      {degraded && <div className="tf-alert" role="alert">Some account benefits couldn’t be verified. Public tools are still available. <button onClick={() => location.reload()}>Try again</button></div>}
      {!count && <div className="tf-empty"><Search size={26} aria-hidden /><h3>No matching tools</h3>
        <p>Try “APS”, “bursary” or “past papers”, or remove a filter to see more options.</p>
        <button className="tf-open" onClick={reset}>Show all tools</button></div>}
      <Study summary={study} actions={actions} visible={ids} />
      <div className="tf-grid">
        {matches.map(group => {
          const [lead, ...others] = group.ids;
          if(["paired_application_companion","mobile_application_companion","portal_assisted_fill"].includes(lead))
            return <article key="assistance" className="tf-alerts" data-goal="apply">
              <header><h2>Browser and mobile assistance</h2>
                <p>Test only · Pairing connects a session. You approve fields separately. No application is submitted.</p>
                <a className="tf-open" href="/product/devices">Check supported devices</a>
                <p><a href="/applications/simulation?kind=course">Practise manually for free</a></p>
              </header>
              <div>{group.ids.map(id=><Entry dates={dates} key={id} id={id} actions={actions} simulation={simulation}/>)}</div>
            </article>;
          if(lead==="shared_study_plan")return <article key={lead} className="tf-alerts tf-sharing" data-goal="organise">
            <header><h2>What your adviser sees</h2>
              <p>Fictional recipient view · Water technology at River College · 2027 intake · Backup route.</p>
              <p>Marks, identity details, references, private notes, household finances and documents stay private. Revoke under My plan. Saved copies cannot be recalled.</p>
              <Link prefetch={false} className="tf-open" href="/sharing/review">View a plan shared with me</Link>
            </header>
            <div><Entry dates={dates} id={lead} actions={actions} simulation={simulation}/>
              {actions[lead].action==="open"&&<a href="/dashboard?view=saved">Review my own shortlist free</a>}
            </div>
          </article>;
          if (["practice_application","application_readiness_check","reusable_preparation_packs","editable_pdf_drafts","comparison_pack"].includes(lead))
            return <article key="preparation" className="tf-alerts" data-goal="apply">
              <header><h2>Before you apply</h2><p>Test only · Try a fictional form for free. You review, sign and submit your own application.</p>
                <a className="tf-open" href="/applications/simulation?kind=course">Practise for free</a>
                <p>Fictional example · At River College the intake is missing and the document list needs confirmation. R30,000 annual tuition less R12,000 in confirmed tuition aid leaves R18,000 to cover.</p>
              </header>
              <div>{group.ids.map(id=><Entry dates={dates} key={id} id={id} actions={actions} simulation={simulation}/>)}</div>
            </article>;
          if (lead==="total_cost_comparison"||lead==="residence_comparison"||lead==="funding_comparison") return <article key="affordability" className="tf-afford" data-goal="funding">
            <header><h2>Affordability</h2>
              <p>Illustrative annual budget · R60,000 tuition + R30,000 rent − R40,000 confirmed tuition aid = <strong>R50,000 uncovered</strong>. No other charges in this example.</p>
              {actions.funding_gap_estimate.action==="open" && <a className="tf-open" href={actions.funding_gap_estimate.href!}>Build a free budget</a>}
            </header>
            <div>{group.ids.map(id=><Entry dates={dates} key={id} id={id} actions={actions} simulation={simulation}/>)}</div>
          </article>;
          if (["funding_watch","saved_search_updates","shortlist_change_monitor","personalised_reminders","change_digest"].includes(lead))
            return <article key="alerts" className="tf-alerts" data-goal="organise">
              <header><h2>In-app alerts</h2>
                <p>Free funding checks are scheduled every six hours. Only supported matches produce a notice. Pro settings are in preview. Automatic Pro delivery is planned.</p>
                <p>Example only · If a verified closing date moved from 18 to 20 December, review your plans and confirm the date in the <a href="https://www.polokwane.gov.za/wp-content/uploads/Advert.pdf" target="_blank" rel="noreferrer">official bursary notice</a>. This example does not announce an extension.</p>
                <a className="tf-open" href="/alerts">Manage alerts</a>
              </header>
              <div>{group.ids.map(id=><Entry dates={dates} key={id} id={id} actions={actions} simulation={simulation}/>)}</div>
            </article>;
          if (["personal_deadline_calendar","provider_document_checklists","application_timeline","calendar_export"].includes(lead))
            return <article key="planning" data-goal="apply" className="tf-afford tf-calendar">
              <header><h2>Plan application deadlines</h2><p>Track applications free. Check your access to each planning tool below.</p>
                <a className="tf-open" href="/product/application-tracker">How tracking works</a></header>
              <div>{group.ids.map(id=><Entry dates={dates} key={id} id={id} actions={actions} simulation={simulation}/>)}</div>
            </article>;
          const Icon = icons[lead] ?? BookOpen;
          return <article key={lead} data-goal={group.goal}>
            <div className="tf-main"><span className="tf-icon"><Icon aria-hidden size={22} /></span>
              <Entry dates={dates} id={lead} actions={actions} simulation={simulation} />
            </div>
            {!!others.length && <details key={others.join(",")} open={filtering || undefined}>
              <summary>{others.length} related {others.length === 1 ? "feature" : "features"}<ChevronDown aria-hidden size={18} /></summary>
              {others.map(id => <Entry dates={dates} key={id} id={id} actions={actions} simulation={simulation} />)}
            </details>}
          </article>;
        })}
      </div>
      {!degraded && <div className="tf-pricing"><a href="/pricing">Launch pricing &amp; enquiries</a>
        <p>Paid plans are open for enquiries only. Enquiring doesn’t unlock tools. Limited previews depend on supported data.</p>
        {signedIn && <a href="/account/plan">My plan</a>}
      </div>}
    </section>
  </div></div>;
}
