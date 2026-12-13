import {LaunchLinks} from "@/app/funding/plan/LaunchLinks";
import {availableViews} from "@/lib/funding/budget-server";
import {AddChoice} from "@/app/compare/Tray";
import Link from "next/link";
import { BookOpen, CalendarDays, CheckCircle2, ChevronRight, CircleHelp, Clock3, ExternalLink, FileCheck2, GraduationCap, Info, MapPin, ShieldCheck, Target, Wallet, XCircle } from "lucide-react";
import { ApplyLink } from "@/app/components/applications/ApplyLink";
import { admissionScoreRules } from "@/lib/admission-rules";
import { feeBaselineLabel, feeLabel, sourceReviewDue, type CatalogueOffering } from "@/lib/catalogue/model";
import { CourseActionProvider, CourseActions } from "./CourseActions";
import { CourseSectionNav } from "./CourseSectionNav";
import { OfferingFitChecker } from "./OfferingFitChecker";
import { courseDate, subjectLabel } from "@/lib/catalogue/fit-form";
import { getPublishedResources } from "@/lib/resources/published";
import { relatedGuides } from "@/lib/resources/packs";

const sourceKinds = { requirements: "Entry requirements", fees: "Fees", applications: "Applications", identity: "Programme details", historical: "Historical reference" };

export async function PublishedCourse({ offering: o, returnTo="/courses" }: { offering: CatalogueOffering; returnTo?:string }) {
  const manual = o.requirements.ruleId===null;
  const shortIntro = o.description.match(/^.{60,}?[.!?](?=\s|$)/)?.[0] ?? o.description;
  const scoreName = admissionScoreRules.find(rule => rule.id === o.requirements.ruleId)?.scoreName ?? "Institution score";
  const statusLabel = o.application.status === "unknown" ? "Status unconfirmed" : `Applications ${o.application.status}`;
  const StatusIcon = o.application.status === "closed" ? XCircle : o.application.status === "open" ? CheckCircle2 : CircleHelp;
  const requirements = o.requirements.subjects.map(item => ({ label: [item.subjectId, ...(item.alternativeSubjectIds ?? [])].map(subjectLabel).join(" or "), value: `${item.minimumPercentage}%`, note: "Recorded subject minimum" }));
  const relatedResources = relatedGuides(await getPublishedResources().catch(() => []), o.intakeYear, [o.institutionName]);
  return <CourseActionProvider key={o.id} offering={o}><div className="cc-course-page">
    <header className="cc-course-hero">
      <div className="cc-course-shell">
        <nav className="cc-course-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={14} aria-hidden="true" /><Link href={returnTo}>{returnTo==="/courses"?"Courses":"Back to results"}</Link><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">Programme details</span></nav>
        <div className="cc-course-hero-grid">
          <div>
            <div className="cc-course-institution"><span className="cc-course-institution-icon"><GraduationCap size={24} aria-hidden="true" /></span><div><Link href={`/institutions/${o.institutionId}`}>{o.institutionName}</Link><span><MapPin size={14} aria-hidden="true" />{o.campus}{o.campus !== o.city ? ` · ${o.city}` : ""}</span></div></div>
            <h1>{o.name}</h1>
            <p className="cc-course-intro">{shortIntro || "Explore the recorded requirements, fee evidence and application guidance for this programme."}</p>
            <div className="cc-course-chips"><span><Clock3 size={16} aria-hidden="true" />{o.durationYears===null ? "Duration unconfirmed" : o.durationYears+(o.durationYears===1?" year":" years")}</span><span><BookOpen size={16} aria-hidden="true" />{o.studyMode}</span><span><CalendarDays size={16} aria-hidden="true" />{o.intakeYear} intake</span></div>
            <div className="cc-course-hero-actions"><a className="button button-primary" href="#check-my-fit"><Target size={18} aria-hidden="true" />{manual ? "Check trade entry" : "Check my fit"}</a><CourseActions compact /><AddChoice id={o.id} name={o.name}/><ApplyLink nativeNavigation type="course" id={o.id} className="cc-course-guidance-link">Application guidance</ApplyLink></div>
          </div>
          <div className={`cc-course-intake is-${o.application.status}`}>
            <span className="cc-course-eyebrow">APPLICATION SNAPSHOT</span>
            <StatusIcon size={25} aria-hidden="true" /><strong>{statusLabel}</strong>
            <span>When checked <time dateTime={o.application.checkedOn}>{courseDate(o.application.checkedOn)}</time></span>
            <p>{o.application.status === "closed" ? "This intake was closed at the last check. Confirm any changes with the institution." : o.application.status === "open" ? "Recorded as open at the last check. Confirm the current window before applying." : "A current application window has not been confirmed. Check the official notice."}</p>
            <a href={o.application.informationUrl} target="_blank" rel="noreferrer">Check official notice<ExternalLink size={15} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="cc-course-trust"><ShieldCheck size={17} aria-hidden="true" /><span>{sourceReviewDue(o) ? "Source review due" : "Source-linked programme"} · Sources checked <time dateTime={o.reviewedOn}>{courseDate(o.reviewedOn)}</time></span><a href="#sources">View evidence</a></div>
      </div>
    </header>
    <CourseSectionNav />
    <div className="cc-course-shell cc-course-layout">
      <article className="cc-course-main">
        <section id="overview" className="cc-course-section" tabIndex={-1} aria-labelledby="course-overview-heading">
          <div className="cc-course-section-heading"><span className="cc-course-heading-icon"><BookOpen size={21} aria-hidden="true" /></span><div><span className="cc-course-eyebrow">THE BIG PICTURE</span><h2 id="course-overview-heading">Your programme at a glance</h2></div></div>
          {shortIntro !== o.description ? <p className="cc-course-overview-intro">{o.description}</p> : null}
          <div className="cc-course-facts">
            <div><GraduationCap size={21} aria-hidden="true" />{manual ? <><span>Entry</span><strong className="cc-course-fact-detail">Provider assessment</strong><small>No APS recorded</small></> : <><span>Minimum {scoreName}</span><strong>{o.requirements.minimumAps}</strong><small>Uses {o.institutionName}’s method.</small></>}</div>
            <div><FileCheck2 size={21} aria-hidden="true" /><span>Required subjects</span><strong className="cc-course-fact-detail">{requirements.map(r => `${r.label} ${r.value}`).join(" · ") || "See entry requirements"}</strong><small>Confirm all entry conditions with the provider.</small></div>
            <div><Wallet size={21} aria-hidden="true" /><span>Fee information</span><strong className="cc-course-fact-detail">{feeLabel(o)}</strong><small>{o.fees.scenario ? "A planning scenario, subject to the qualifications below." : "Request an official quotation before budgeting."}</small></div>
            <div className={`cc-course-fact-status is-${o.application.status}`}><StatusIcon size={21} aria-hidden="true" /><span>Application status</span><strong className="cc-course-fact-detail">{statusLabel}</strong><small>Checked {courseDate(o.application.checkedOn)}. Confirm changes.</small></div>
          </div>
          <p className="cc-course-note"><Info size={18} aria-hidden="true" /><span>CourseCompass compiled these public facts. This is not institutional endorsement or an admission offer. Capacity, selection and final results apply even when academic minimums are met.</span></p>
        </section>
        <section id="entry-requirements" className="cc-course-section cc-course-panel" tabIndex={-1} aria-labelledby="course-requirements-heading">
          <div className="cc-course-section-heading"><span className="cc-course-heading-icon"><FileCheck2 size={21} aria-hidden="true" /></span><div><span className="cc-course-eyebrow">WHAT YOU NEED</span><h2 id="course-requirements-heading">Entry requirements</h2></div></div>
          {o.requirements.ruleId===null ? <p>{o.requirements.entry}</p> : <><p>Review every recorded minimum together. Your APS alone does not determine admission.</p>
          <dl className="cc-course-requirements"><div><dt>{scoreName}</dt><dd><strong>{o.requirements.minimumAps} minimum</strong><span>Calculated using this institution’s method.</span></dd></div>{requirements.map(r => <div key={r.label}><dt>{r.label}</dt><dd><strong>At least {r.value}</strong><span>{r.note}</span></dd></div>)}<div><dt>Language</dt><dd><strong>{o.requirements.acceptedLanguages.join(" or ")} HL/FAL · {o.requirements.languageMinimum}%</strong><span>Subject to language-of-instruction conditions.</span></dd></div><div><dt>School qualification</dt><dd><strong>{o.requirements.qualificationSystems.join(" / ")}</strong><span>{o.requirements.requiresBachelorsEntry ? "A certificate granting bachelor's entry or appropriate exemption is required." : "Confirm qualification-specific conditions with the institution."}</span></dd></div></dl></>}
          {o.requirements.selectionNotes.length ? <details className="cc-course-disclosure" open><summary>Other selection conditions</summary><div><ul>{o.requirements.selectionNotes.map(note => <li key={note}>{note}</li>)}</ul></div></details> : null}
          <a className="cc-course-inline-link" href={o.officialCourseUrl} target="_blank" rel="noreferrer">Read the official programme requirements<ExternalLink size={16} aria-hidden="true" /></a>
          <div className="data-guide-links">
            <a href="#requirement-source">View the evidence for these requirements</a>
            {!manual && <Link href={`/resources/methodology#${o.requirements.ruleId}`}>How this admission score is calculated</Link>}
          </div>
        </section>
        {manual ? <section tabIndex={-1} id="check-my-fit" className="cc-course-section cc-course-panel"><h2>Check trade entry</h2><p>This apprenticeship has no automated APS check. Use the entry subjects above and confirm the trade test, duration and placement with the college.</p><a className="cc-course-inline-link" href={o.officialCourseUrl}>Check the college’s artisan requirements</a></section> : <OfferingFitChecker offering={o} />}
        <section id="fees-funding" className="cc-course-section cc-course-panel" tabIndex={-1} aria-labelledby="course-fees-heading">
          <div className="cc-course-section-heading"><span className="cc-course-heading-icon"><Wallet size={21} aria-hidden="true" /></span><div><span className="cc-course-eyebrow">PLAN THE COST</span><h2 id="course-fees-heading">Fees &amp; funding</h2></div></div>
          <h3>Fees and budgeting</h3><LaunchLinks views={await availableViews()} course={o.id}/>
          <div className="cc-course-fee-breakdown"><div><span>Fee evidence · {o.fees.year}</span><strong>{feeBaselineLabel(o)}</strong><p>{o.fees.scope}</p><p>{o.fees.inclusions}</p></div><div className="cc-course-fee-scenario"><span>{o.fees.scenario ? `Planning scenario · ${o.fees.scenario.year}` : "Current quotation needed"}</span><strong>{feeLabel(o)}</strong><p>{o.fees.scenario?.assumption ?? "An official fee amount has not been verified. Request a quotation before budgeting."}</p></div></div>
          <a className="cc-course-inline-link" href={o.fees.quoteUrl} rel="noreferrer" target="_blank">{manual ? "Ask the college about costs" : "Get an official fee quotation"}<ExternalLink size={16} aria-hidden="true" /></a>
          <div className="data-guide-links"><Link href="/resources/methodology#course-fit">How to read the fee figures</Link></div>
          <div className="cc-course-funding"><h3>Funding this qualification</h3><p>Explore linked funding options for {o.institutionName}, including residence support. Check the exact qualification and each provider’s conditions.</p><Link className="cc-course-clickable-card" href={`/bursaries?institution=${o.institutionId}&includeUnknown=true`}><span className="cc-course-heading-icon"><GraduationCap size={23} aria-hidden="true" /></span><span><strong>Find funding and residence support</strong><small>Bursaries, financial support and provider evidence</small></span><ChevronRight size={20} aria-hidden="true" /></Link></div>
        </section>
        <section id="applications" className="cc-course-section cc-course-panel" tabIndex={-1} aria-labelledby="course-applications-heading">
          <div className="cc-course-section-heading"><span className="cc-course-heading-icon"><CalendarDays size={21} aria-hidden="true" /></span><div><span className="cc-course-eyebrow">YOUR NEXT STEP</span><h2 id="course-applications-heading">Applications</h2></div></div>
          <div className={`cc-course-application-notice is-${o.application.status}`}><StatusIcon size={21} aria-hidden="true" /><div><strong>{statusLabel}</strong><p>Applications were <strong>{o.application.status}</strong> when checked on <time dateTime={o.application.checkedOn}>{courseDate(o.application.checkedOn)}</time>. {o.application.statusBasis ?? "No new intake dates are inferred. Check the official notice for changes."}</p>{o.application.closingDate ? <p>Published deadline: <time dateTime={o.application.closingDate}>{courseDate(o.application.closingDate)}</time>. Confirm any late-opening notice with the institution.</p> : <p>No closing date is recorded for this offering.</p>}</div></div>
          <p>Use the guided flow to prepare your details and review the official application destination. Saving a choice to your tracker does not submit an application.</p>
          <div className="cc-course-application-actions"><ApplyLink nativeNavigation type="course" id={o.id} /><a className="cc-course-inline-link" href={o.application.informationUrl} target="_blank" rel="noreferrer">Official application information<ExternalLink size={16} aria-hidden="true" /></a></div>
          <details className="cc-course-disclosure" open><summary>Programme identifiers</summary><div><p>{o.officialProgrammeCode ? `Current programme code: ${o.officialProgrammeCode}` : "The current intake's official application code has not been confirmed. Choose the programme on the institution's official system."}</p>{o.historicalIdentifiers.map(item => <p key={`${item.year}-${item.programmeCode}`}>{item.year} reference only: {item.programmeCode} · curriculum {item.curriculumCode}. Confirm current codes before applying.</p>)}</div></details>
        </section>
        <section id="sources" className="cc-course-section cc-course-panel" tabIndex={-1} aria-labelledby="course-sources-heading">
          <div className="cc-course-section-heading"><span className="cc-course-heading-icon"><ShieldCheck size={21} aria-hidden="true" /></span><div><span className="cc-course-eyebrow">CHECK THE EVIDENCE</span><h2 id="course-sources-heading">Sources &amp; evidence</h2></div></div>
          <p>Official references behind this programme. Check dates describe our recorded review, rather than live confirmation.</p>
          {o.confidence && <details className="cc-course-disclosure" open><summary>What the sources confirm</summary><div><p>Provider context refers to the faculty base or trade stream. Confirm your exact venue and any additional selection rules.</p><ul>{Object.entries(o.confidence).map(([field,value])=><li key={field}>{field[0].toUpperCase()+field.slice(1)} · {value}</li>)}</ul></div></details>}
          <ol className="cc-course-sources">{o.sources.map((source, index) => <li id={index === o.sources.findIndex((item) => item.kind === "requirements") ? "requirement-source" : undefined} key={`${source.kind}-${source.url}-${index}`}><span className="cc-course-source-kind">{sourceKinds[source.kind]}</span><a href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={16} aria-hidden="true" /></a><p>{source.section}</p><span className="cc-course-source-meta">{source.year ?? "Current web guidance"} · Checked <time dateTime={source.checkedOn}>{courseDate(source.checkedOn)}</time></span>{source.accessMethod === "indexed" ? <small>Reviewed via indexed official text; direct retrieval unavailable.</small> : source.accessMethod === "unavailable" ? <small>Source could not be retrieved during review.</small> : null}</li>)}</ol>
          {relatedResources.length ? <div className="cc-course-related"><h3>Related prospectuses and guides</h3><ul>{relatedResources.map(({ id, title }) => <li key={id}><Link href={`/resources/${id}`}>{title}</Link></li>)}</ul></div> : null}
          <Link className="cc-course-inline-link" href="/resources/sources?group=courses">Search the course source register</Link>{" "}
          <Link className="cc-course-inline-link" href="/corrections">Report an incorrect or outdated detail</Link>
        </section>
      </article>
      <aside className="cc-course-sidebar" aria-label="Programme actions"><div className="cc-course-sidebar-inner">
        <div className="cc-course-panel cc-course-plan"><span className="cc-course-heading-icon"><Target size={23} aria-hidden="true" /></span><h2>Make your next move</h2><p>Review the requirements and save this option to your account.</p><a className="button button-primary" href="#check-my-fit"><Target size={18} aria-hidden="true" />{manual ? "Check trade entry" : "Check my fit"}</a><CourseActions /><div className="cc-course-sidebar-guidance"><ApplyLink nativeNavigation type="course" id={o.id} className="cc-course-inline-link">Application guidance</ApplyLink><span>Preparation only. Admission and application windows remain with the institution.</span></div></div>
        <div className="cc-course-sidebar-footer"><ShieldCheck size={19} aria-hidden="true" /><p>Built on official sources.<br /><a href="#sources">Review the evidence</a></p></div>
        <Link className="cc-course-back-link" href={returnTo}>Back to courses<ChevronRight size={16} aria-hidden="true" /></Link>
      </div></aside>
    </div>
  </div></CourseActionProvider>;
}
