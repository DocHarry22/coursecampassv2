import Link from "next/link";
import { AlertTriangle, BookOpen, ChevronRight, Clock3, GraduationCap, MapPin, Target } from "lucide-react";
import { ApplyLink } from "@/app/components/applications/ApplyLink";
import { COURSE_DATA_NOTICE } from "@/lib/courses/course-data";
import type { Course } from "@/lib/courses/course-types";
import { courseDate } from "@/lib/catalogue/fit-form";
import { CourseSectionNav } from "./CourseSectionNav";

/** Legacy planning examples use the same layout without claiming verified rules. */
export function PlanningCourse({ course: c }: { course: Course }) {
  return <div className="cc-course-page">
    <header className="cc-course-hero"><div className="cc-course-shell">
      <nav className="cc-course-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={14} aria-hidden="true" /><Link href="/courses">Courses</Link><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">Planning example</span></nav>
      <div className="cc-course-hero-grid"><div><div className="cc-course-institution"><span className="cc-course-institution-icon"><GraduationCap size={24} aria-hidden="true" /></span><div><Link href={`/institutions/${c.institutionId}`}>{c.institutionName}</Link><span><MapPin size={14} aria-hidden="true" />{c.campusName} · {c.city}</span></div></div><h1>{c.title}</h1><p className="cc-course-intro">{c.qualificationType.replaceAll("-", " ")} · {c.city}, {c.province}</p><div className="cc-course-chips"><span><Clock3 size={16} aria-hidden="true" />{c.durationYears === null ? "Confirm duration" : c.durationYears < 1 ? "Less than 1 year" : `${c.durationYears} years`}</span><span><BookOpen size={16} aria-hidden="true" />{c.studyMode}</span></div><div className="cc-course-hero-actions"><a className="button button-primary" href="#check-my-fit"><Target size={18} aria-hidden="true" />Check my fit</a><ApplyLink nativeNavigation type="course" id={c.id} className="cc-course-guidance-link">Application guidance</ApplyLink></div></div><div className="cc-course-intake is-unknown"><span className="cc-course-eyebrow">PLANNING EXAMPLE</span><AlertTriangle size={25} aria-hidden="true" /><strong>Current intake unconfirmed</strong><p>Confirm this planning example with the institution before relying on requirements, fees or dates.</p></div></div>
    </div></header>
    <CourseSectionNav />
    <div className="cc-course-shell cc-course-layout"><article className="cc-course-main">
      <section id="overview" className="cc-course-section cc-course-panel" tabIndex={-1}><span className="cc-course-eyebrow">SEEDED PLANNING EXAMPLE</span><h2>Programme overview</h2><p className="cc-course-note"><AlertTriangle size={18} aria-hidden="true" /><span>{COURSE_DATA_NOTICE}</span></p><p>{c.description}</p></section>
      <section id="entry-requirements" className="cc-course-section cc-course-panel" tabIndex={-1}><h2>Entry requirements</h2><p>Illustrative APS: {c.apsRequired}+. Current programme, subject and qualification rules need official confirmation.</p></section>
      <section id="check-my-fit" className="cc-course-section cc-course-panel" tabIndex={-1}><h2>Check your academic fit</h2><p>Use the full APS calculator to compare institution methods. This planning example does not have a verified programme-specific marks check.</p><Link className="button button-primary" href="/aps-calculator">Open APS calculator</Link></section>
      <section id="fees-funding" className="cc-course-section cc-course-panel" tabIndex={-1}><h2>Fees &amp; funding</h2><p>No verified fee amount is attached to this planning example. Request current fees from the institution.</p><Link className="cc-course-inline-link" href={`/bursaries?institution=${c.institutionId}&includeUnknown=true`}>Find funding and residence support</Link></section>
      <section id="applications" className="cc-course-section cc-course-panel" tabIndex={-1}><h2>Applications</h2><p>{c.applicationDeadline ? `The mock catalogue lists ${courseDate(c.applicationDeadline)}. Confirm the live date and application status with the institution.` : "No deadline is listed in the mock catalogue. Confirm current application dates with the institution."}</p><ApplyLink nativeNavigation type="course" id={c.id} /></section>
      <section id="sources" className="cc-course-section cc-course-panel" tabIndex={-1}><h2>Sources &amp; evidence</h2><p>Current official programme evidence has not been attached to this planning example.</p><Link className="cc-course-inline-link" href={`/institutions/${c.institutionId}`}>View institution</Link></section>
    </article><aside className="cc-course-sidebar" aria-label="Planning actions"><div className="cc-course-sidebar-inner"><div className="cc-course-panel cc-course-plan"><h2>Prepare your application</h2><p>Confirm this planning example on the official site before applying.</p><ApplyLink nativeNavigation type="course" id={c.id} /><div className="cc-course-sidebar-guidance"><Link className="cc-course-inline-link" href="/courses">Browse published programmes</Link></div></div></div></aside></div>
  </div>;
}
