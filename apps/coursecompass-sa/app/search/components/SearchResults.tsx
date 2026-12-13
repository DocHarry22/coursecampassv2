"use client";

import { feeLabel } from "@/lib/catalogue/model";

import Link from "next/link";
import Image from "next/image";
import { Bookmark, ChevronRight, Clock3, GraduationCap, MapPin, RefreshCw, Search, Wifi } from "lucide-react";
import type { Course, SearchSort } from "@/lib/search/search-types";

export function BookmarkButton({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return <button aria-label={`${active ? "Remove" : "Add"} ${label} ${active ? "from" : "to"} bookmarks`} aria-pressed={active} className={`search-bookmark ${active ? "is-active" : ""}`} onClick={onClick} title={active ? "Remove bookmark" : "Save bookmark"} type="button"><Bookmark fill={active ? "currentColor" : "none"} size={18} /></button>;
}

export function SearchResultsHeader({ count, sort, onSortChange }: { count: number; sort: SearchSort; onSortChange: (sort: SearchSort) => void }) {
  return <header className="search-results-header"><div><h2>Published course catalogue</h2><p className="helper-text">APS scales differ between institutions. Use the marks checker for eligibility comparisons. Budget filters omit unverified fees.</p><span>{count} {count === 1 ? "result" : "results"}</span></div><label>Sort by:<select aria-label="Sort search results" value={sort} onChange={(event) => onSortChange(event.target.value as SearchSort)}><option value="relevance">Relevance</option><option value="aps">Lowest listed score (scales differ)</option><option value="fees">Lowest Fees</option><option value="deadline">Application Deadline</option><option value="institution">Institution Name</option></select></label></header>;
}

export function CourseResultCard({ course, bookmarked, onBookmark }: { course: Course; bookmarked: boolean; onBookmark: () => void }) {
  const deadline = new Date(`${course.deadline}T12:00:00`).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
  return <article className="course-result-card">
    <div className="course-result-thumb"><Image alt="" fill loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} sizes="83px" src={course.thumbnail} /><span>{course.institutionName.split(" ").map((part) => part[0]).slice(0, 3).join("")}</span></div>
    <div className="course-result-copy"><div className="course-result-title"><div><h3>{course.title}</h3><Link href={`/institutions/${course.institutionId}`}>{course.institutionName}</Link></div><span className="course-match">{course.catalogue ? "Source checked" : "Planning example"}</span></div>
      <div className="course-result-meta"><span><MapPin size={13} />{course.location}</span><span><Clock3 size={13} />{course.duration}</span><span><Wifi size={13} />{course.studyMode}</span></div>
      <div className="course-result-stats"><span><small>APS required</small><strong>{course.apsRequired??"Not listed"}</strong></span><span><small>Est. annual fees</small><strong>{course.catalogue ? feeLabel(course.catalogue) : "Verify with institution"}</strong></span><span><small>Application status</small><strong>{course.catalogue ? `${course.catalogue.application.status} when checked ${course.catalogue.application.checkedOn}` : "Check official dates"}</strong></span></div>
    </div>
    <div className="course-result-actions"><BookmarkButton active={bookmarked} label={course.title} onClick={onBookmark} /><Link href={`/courses/${course.id}`}>View Details <ChevronRight size={14} /></Link></div>
  </article>;
}

export function ResultsSkeleton() {
  return <div className="search-results-skeleton" aria-label="Loading course matches" role="status">{Array.from({ length: 5 }, (_, index) => <div key={index}><span /><div><i /><i /><i /></div><b /></div>)}</div>;
}

export function EmptySearchState({ onClear }: { onClear: () => void }) {
  return <div className="search-results-state"><span><Search size={27} /></span><h3>No course matches yet</h3><p>Try a broader search or remove one or more filters to see more South African study options.</p><button onClick={onClear} type="button">Reset search</button><p><Link href="/product/career-guidance#study-routes">Explore other routes and official sources</Link></p></div>;
}

export function SearchErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className="search-results-state is-error"><span><RefreshCw size={27} /></span><h3>We couldn’t load your matches</h3><p>{message}</p><button onClick={onRetry} type="button"><RefreshCw size={15} />Retry search</button></div>;
}

export function CourseResults({ courses, total, loading, error, visibleCount, bookmarks, sort, onSortChange, onBookmark, onLoadMore, onShowAll, onClear, onRetry }: { courses: Course[]; total: number; loading: boolean; error: string; visibleCount: number; bookmarks: Set<string>; sort: SearchSort; onSortChange: (sort: SearchSort) => void; onBookmark: (id: string, title: string) => void; onLoadMore: () => void; onShowAll: () => void; onClear: () => void; onRetry: () => void }) {
  return <section className="search-results cc-card"><SearchResultsHeader count={total} onSortChange={onSortChange} sort={sort} />
    {loading ? <ResultsSkeleton /> : error ? <SearchErrorState message={error} onRetry={onRetry} /> : !courses.length ? <EmptySearchState onClear={onClear} /> : <><div className="course-results-list">{courses.slice(0, visibleCount).map((course) => <CourseResultCard bookmarked={bookmarks.has(course.id)} course={course} key={course.id} onBookmark={() => onBookmark(course.id, course.title)} />)}</div>{visibleCount < courses.length ? <div className="search-results-footer"><button onClick={onLoadMore} type="button">Load more courses</button><button onClick={onShowAll} type="button">View all results <GraduationCap size={15} /></button></div> : null}</>}
  </section>;
}
