"use client";

import Link from "next/link";
import Image from "next/image";
import { Bookmark, BriefcaseBusiness, ChevronRight, Code2, GraduationCap, HeartPulse, Settings2, Star } from "lucide-react";
import type { Course, CourseField, CourseStatistics, Institution } from "@/lib/courses/course-types";

export function CourseStatisticsGrid({ statistics, onTotal, onSaved, onRecommended, onApplications }: { statistics: CourseStatistics; onTotal: () => void; onSaved: () => void; onRecommended: () => void; onApplications: () => void }) {
  const items = [
    { label: "Published programmes", value: statistics.totalCourses.toLocaleString("en-ZA"), helper: `Across ${statistics.institutionCount} institutions`, icon: GraduationCap, tone: "blue", onClick: onTotal },
    { label: "Saved Courses", value: statistics.savedCourses.toLocaleString("en-ZA"), helper: "Courses saved", icon: Bookmark, tone: "green", onClick: onSaved },
    { label: "Find your route", value: "Compare", helper: "Use your actual marks", icon: Star, tone: "purple", onClick: onRecommended },
    { label: "Your applications", value: "Open planner", helper: "View your recorded choices", icon: BriefcaseBusiness, tone: "orange", onClick: onApplications },
  ];
  return <section className="course-statistics-grid" aria-label="Course summary">{items.map((item) => <button className={`course-stat-card course-stat-${item.tone} cc-card`} key={item.label} onClick={item.onClick}><span><item.icon size={26} /></span><div><small>{item.label}</small><strong>{item.value}</strong><p>{item.helper}</p></div><ChevronRight size={16} /></button>)}</section>;
}

const fieldIcons = { code: Code2, briefcase: BriefcaseBusiness, settings: Settings2, heart: HeartPulse, graduation: GraduationCap } as const;

export function RecommendedFieldsCard({ fields, onSelect }: { fields: CourseField[]; onSelect: (field: string) => void }) {
  return <section className="course-side-card cc-card"><header><h2>Explore study fields</h2><Link href="/courses">View All</Link></header><div>{fields.map((field) => { const Icon = fieldIcons[field.icon as keyof typeof fieldIcons] ?? GraduationCap; return <button key={field.id} onClick={() => onSelect(field.id)}><span className={`course-field-icon course-field-${field.icon}`}><Icon size={16} /></span><strong>{field.name}</strong><small>{field.courseCount} courses</small><ChevronRight size={16} /></button>; })}</div></section>;
}

export function TopCourseInstitutionsCard({ institutions }: { institutions: Institution[] }) {
  return <section className="course-side-card cc-card"><header><div><h2>Institutions in this catalogue</h2><small>Published programmes, not institutional rankings</small></div><Link href="/institutions">View All</Link></header><div>{institutions.map((institution, index) => <Link key={institution.id} href={`/institutions/${institution.id}`}><span className={`course-institution-logo logo-${index}`}>{institution.shortName}</span><strong>{institution.name}</strong><small>{institution.courseCount} courses</small><ChevronRight size={16} /></Link>)}</div></section>;
}

export function RecentlyViewedCoursesCard({ courses, savedIds, onToggle }: { courses: Course[]; savedIds: Set<string>; onToggle: (course: Course) => void }) {
  return <section className="course-side-card recently-viewed-card cc-card"><header><h2>Recently Viewed</h2><Link href="/courses">View All</Link></header>{courses.length ? <div>{courses.slice(0, 3).map((course) => <div className="recent-course" key={course.id}><Link href={`/courses/${course.id}`}><Image alt="" height={48} loading="lazy" src={course.campusImage} unoptimized width={66} /></Link><span><Link href={`/courses/${course.id}`}><strong>{course.title}</strong></Link><small>{course.institutionName}</small></span><button aria-label={savedIds.has(course.id) ? `Remove ${course.title} from saved courses` : `Save ${course.title}`} aria-pressed={savedIds.has(course.id)} onClick={() => onToggle(course)}>{savedIds.has(course.id) ? <Bookmark fill="currentColor" size={17} /> : <Bookmark size={17} />}</button></div>)}</div> : <p className="recent-empty">Courses you open will appear here.</p>}</section>;
}

export function CourseSideCardsSkeleton() {
  return <aside className="course-side-column" aria-label="Loading recommendations" role="status">{Array.from({ length: 3 }, (_, index) => <section className="course-side-skeleton cc-card" key={index}><strong /><span /><span /><span /></section>)}</aside>;
}
