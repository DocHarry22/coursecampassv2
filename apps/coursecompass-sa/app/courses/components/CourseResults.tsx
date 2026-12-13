"use client";
import {AddChoice} from "@/app/compare/Tray";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, Bookmark, BookOpen, CalendarDays, ChevronLeft, ChevronRight, Clock3, Grid2X2, Heart, List, MapPin, RefreshCw, SearchX, UsersRound } from "lucide-react";
import type { Course, CourseSearchResponse, CourseView } from "@/lib/courses/course-types";
import { feeLabel } from "@/lib/catalogue/model";
import { COURSE_DATA_NOTICE } from "@/lib/courses/course-data";

const statusClass: Record<Course["status"], string> = {
  "Source checked": "new", "Planning example": "new", "Top Match": "top", Popular: "popular", New: "new", "Applications Open": "open", "Closing Soon": "closing", Online: "online",
};

function CourseImage({ course, compact = false }: { course: Course; compact?: boolean }) {
  const [src, setSrc] = useState(course.campusImage || "/og-dashboard.png");
  return <Image alt={`CourseCompass illustration for ${course.institutionName}; not a campus photograph`} height={compact ? 104 : 190} loading="lazy" onError={() => setSrc("/og-dashboard.png")} src={src} unoptimized width={compact ? 156 : 420} />;
}

export function CourseStatusBadge({ status }: { status: Course["status"] }) {
  return <span className={`course-status course-status-${statusClass[status]}`}>{status === "Top Match" ? <span aria-hidden="true">●</span> : null}{status}</span>;
}

export function CourseMatchBadge({ value }: { value: number }) {
  return <span className="course-match-badge">Compare your marks</span>;
}

export function CourseBookmarkButton({ course, saved, saving, onToggle }: { course: Course; saved: boolean; saving: boolean; onToggle: (course: Course) => void }) {
  return <button className={`course-bookmark ${saved ? "is-saved" : ""}`} disabled={saving} aria-label={saved ? `Remove ${course.title} from saved courses` : `Save ${course.title}`} aria-pressed={saved} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onToggle(course); }} type="button">{saved ? <Bookmark fill="currentColor" size={19} /> : <Heart size={20} />}</button>;
}

export function CourseCard({ course, saved, saving, onToggle, returnTo }: { returnTo?:string; course: Course; saved: boolean; saving: boolean; onToggle: (course: Course) => void }) {
  const router = useRouter();
  const detailHref = `/courses/${course.id}`+(returnTo && returnTo!=="/courses"?"?from="+encodeURIComponent(returnTo):"");
  return <article className="course-card cc-card" onMouseEnter={() => router.prefetch(detailHref)}>
    <div className="course-card-image"><Link href={detailHref} aria-label={`View ${course.title}`}><CourseImage course={course} /></Link><CourseStatusBadge status={course.status} /><CourseBookmarkButton course={course} onToggle={onToggle} saved={saved} saving={saving} /></div>
    <div className="course-card-body"><Link className="course-title-link" href={detailHref}><h3>{course.title}</h3></Link><Link className="course-institution-link" href={`/institutions/${course.institutionId}`}>{course.institutionName}</Link><p className="course-location"><MapPin size={14} />{course.city}, {course.province}</p>
      <div className="course-facts"><span><Clock3 size={15} />{course.durationYears===null ? "Confirm duration" : course.durationYears < 1 ? "Less than 1 year" : `${course.durationYears} ${course.durationYears === 1 ? "Year" : "Years"}`}</span><span><CalendarDays size={15} />{course.studyMode}</span><span><UsersRound size={15} />{course.apsRequired===null?"Trade entry":"APS "+course.apsRequired+"+"}</span></div>
      {course.catalogue ? <p className="course-estimate">{feeLabel(course.catalogue)}<br /><small>{course.catalogue.fees.scenario?"Category-based scenario · ":""}{course.catalogue.application.status === "closed" ? "Applications closed when checked" : "Check application status"} · {course.catalogue.application.checkedOn}</small></p> : null}{course.catalogue && <AddChoice id={course.id} name={course.title+" · "+course.institutionName}/>}<div className="course-card-footer">{course.apsRequired===null?<span>Trade test</span>:<CourseMatchBadge value={course.matchPercentage} />}<Link className="course-details-button" href={detailHref}>View Details</Link></div>
    </div>
  </article>;
}

export function CourseListItem({ course, saved, saving, onToggle, returnTo }: { returnTo?:string; course: Course; saved: boolean; saving: boolean; onToggle: (course: Course) => void }) {
  const detailHref = `/courses/${course.id}`+(returnTo && returnTo!=="/courses"?"?from="+encodeURIComponent(returnTo):"");
  return <article className="course-list-item cc-card"><Link className="course-list-image" href={detailHref}><CourseImage compact course={course} /><CourseStatusBadge status={course.status} /></Link><div className="course-list-main"><Link href={detailHref}><h3>{course.title}</h3></Link><Link className="course-institution-link" href={`/institutions/${course.institutionId}`}>{course.institutionName}</Link><span><MapPin size={14} />{course.city}, {course.province}</span>{course.catalogue && <AddChoice id={course.id} name={course.title+" · "+course.institutionName}/>}</div><div className="course-list-facts"><span><strong>APS</strong>{course.apsRequired===null?"Not listed":course.apsRequired+"+"}</span><span><strong>Duration</strong>{course.durationYears===null ? "Confirm duration" : course.durationYears < 1 ? "< 1 year" : `${course.durationYears} years`}</span><span><strong>Study mode</strong>{course.studyMode}</span><span><strong>Deadline</strong>{course.applicationDeadline ? new Date(`${course.applicationDeadline}T12:00:00`).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" }) : "Not listed"}</span></div>{course.apsRequired===null?<span>Trade test</span>:<CourseMatchBadge value={course.matchPercentage} />}<div className="course-list-actions"><CourseBookmarkButton course={course} onToggle={onToggle} saved={saved} saving={saving} /><Link className="course-details-button" href={detailHref}>View Details</Link></div></article>;
}

export function CourseResultsToolbar({ response, loading, view, onViewChange }: { response?: CourseSearchResponse; loading: boolean; view: CourseView; onViewChange: (view: CourseView) => void }) {
  const total = response?.total ?? 0;
  const start = total ? ((response?.page ?? 1) - 1) * (response?.pageSize ?? 12) + 1 : 0;
  const end = Math.min(total, (response?.page ?? 1) * (response?.pageSize ?? 12));
  return <div className="course-results-toolbar"><p aria-live="polite">{loading ? "Loading course count…" : total ? `Showing ${start.toLocaleString("en-ZA")}–${end.toLocaleString("en-ZA")} of ${total.toLocaleString("en-ZA")} courses` : "Showing 0 courses"}</p><div><span>View as</span><button className={view === "grid" ? "is-active" : ""} aria-label="Grid view" aria-pressed={view === "grid"} data-tip="Grid view" onClick={() => onViewChange("grid")}><Grid2X2 size={19} /></button><button className={view === "list" ? "is-active" : ""} aria-label="List view" aria-pressed={view === "list"} data-tip="List view" onClick={() => onViewChange("list")}><List size={20} /></button></div></div>;
}

export function CourseResults({ response, view, savedIds, savingId, onToggle, returnTo }: { returnTo:string; response: CourseSearchResponse; view: CourseView; savedIds: Set<string>; savingId: string; onToggle: (course: Course) => void }) {
  return <><p className="courses-mock-note"><AlertTriangle size={14} />{response.isMockData ? COURSE_DATA_NOTICE : "Only published intakes appear here. Check the provider’s requirements, location and dates before making plans."}</p>{view === "grid" ? <div className="course-grid">{response.courses.map((course) => <CourseCard returnTo={returnTo} course={course} key={course.id} onToggle={onToggle} saved={savedIds.has(course.id)} saving={savingId === course.id} />)}</div> : <div className="course-list">{response.courses.map((course) => <CourseListItem returnTo={returnTo} course={course} key={course.id} onToggle={onToggle} saved={savedIds.has(course.id)} saving={savingId === course.id} />)}</div>}</>;
}

export function CourseCardSkeleton({ count = 6 }: { count?: number }) {
  return <div className="course-grid course-skeleton-grid" aria-label="Loading courses" role="status">{Array.from({ length: count }, (_, index) => <div className="course-card-skeleton cc-card" key={index}><span className="skeleton-image" /><span /><span /><span /><div><i /><i /><i /></div></div>)}</div>;
}

export function CoursesEmptyState({ onClear }: { onClear: () => void }) {
  return <section className="courses-state cc-card"><span><SearchX size={34} /></span><h2>No courses found</h2><p>Try a broader course name, a different institution, or remove one of your filters.</p><button onClick={onClear}>Clear filters</button><p>A gap here does not rule out a route elsewhere.</p><Link href="/product/career-guidance#study-routes">Explore subjects, alternatives and official sources</Link></section>;
}

export function CoursesErrorState({ onRetry }: { onRetry: () => void }) {
  return <section className="courses-state cc-card" role="alert"><span className="is-error"><AlertTriangle size={34} /></span><h2>We could not load courses</h2><p>Your search and filters have been kept. Try loading the catalogue again.</p><button onClick={onRetry}><RefreshCw size={16} />Retry</button></section>;
}

export function CoursePagination({ page, pageSize, totalPages, onPage, onPageSize }: { page: number; pageSize: number; totalPages: number; onPage: (page: number) => void; onPageSize: (size: 12 | 24 | 48) => void }) {
  const candidates = Array.from(new Set([1, Math.max(1, page - 1), page, Math.min(totalPages, page + 1), totalPages])).sort((a, b) => a - b);
  return <nav className="course-pagination" aria-label="Course result pages"><label>Show<select value={pageSize} onChange={(event) => onPageSize(Number(event.target.value) as 12 | 24 | 48)}><option value="12">12</option><option value="24">24</option><option value="48">48</option></select>per page</label><div><button disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={17} />Previous</button>{candidates.map((candidate, index) => <span key={candidate}>{index > 0 && candidate - candidates[index - 1] > 1 ? <i>…</i> : null}<button className={candidate === page ? "is-active" : ""} aria-current={candidate === page ? "page" : undefined} onClick={() => onPage(candidate)}>{candidate}</button></span>)}<button disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next<ChevronRight size={17} /></button></div><p>Page {page} of {totalPages}</p></nav>;
}

export function CourseStatisticsSkeleton() {
  return <div className="course-statistics-grid" role="status" aria-label="Loading course statistics">{Array.from({ length: 4 }, (_, index) => <div className="course-stat-skeleton cc-card" key={index}><i /><span /><strong /><span /></div>)}</div>;
}

export function ResultsOfflineNotice() {
  return <div className="courses-offline" role="status"><BookOpen size={15} />You’re offline — showing the latest cached catalogue results.</div>;
}
