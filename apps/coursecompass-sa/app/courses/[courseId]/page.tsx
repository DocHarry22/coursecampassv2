import { getPublishedOffering } from "@/lib/catalogue/server";
import { toCourse } from "@/lib/catalogue/client";
import { PublishedCourse } from "@/app/components/catalogue/PublishedCourse";
import type { Metadata } from "next";
import Link from "next/link";
import { ApplyLink } from "@/app/components/applications/ApplyLink";
import { notFound } from "next/navigation";
import { AlertTriangle, CalendarDays, Clock3, GraduationCap, MapPin } from "lucide-react";
import { COURSE_DATA_NOTICE, findMockCourse } from "@/lib/courses/course-data";
import { searchCoursesData } from "@/lib/search/search-data";
import type { Course } from "@/lib/courses/course-types";
import { RecentlyViewedRecorder } from "./RecentlyViewedRecorder";

interface CourseDetailPageProps { params: Promise<{ courseId: string }> }

async function resolveCourse(courseId: string): Promise<Course | undefined> {
  if (courseId.startsWith("cc-")) { const offering = await getPublishedOffering(courseId); return offering ? toCourse(offering) : undefined; }
  const baseId = courseId.replace(/-catalogue-\d+$/, "");
  const current = findMockCourse(baseId);
  if (current) return current;
  const legacy = searchCoursesData.find((item) => item.id === baseId);
  if (!legacy) return undefined;
  const years = Number.parseFloat(legacy.duration);
  return { id: legacy.id, slug: legacy.id, title: legacy.title, description: `${legacy.title} is retained from the existing planning catalogue. Confirm current requirements with ${legacy.institutionName}.`, institutionId: legacy.institutionId, institutionName: legacy.institutionName, institutionLogo: legacy.institutionLogo, campusImage: legacy.thumbnail, campusName: "Main Campus", city: legacy.location.split(",")[0], province: legacy.province, studyField: legacy.fields[0]?.toLowerCase().replaceAll(" ", "-") ?? "", qualificationType: legacy.qualificationType.toLowerCase().replaceAll("'", "").replaceAll(" ", "-"), durationYears: Number.isFinite(years) ? years : 3, studyMode: legacy.studyMode, apsRequired: legacy.apsRequired, annualFees: null, applicationDeadline: legacy.deadline, applicationsOpen: true, status: legacy.studyMode === "Online" ? "Online" : "Popular", matchPercentage: legacy.matchPercentage, tags: legacy.fields, intakeYear: 2027, accreditation: "Verification pending", isBookmarked: legacy.isBookmarked, createdAt: "2026-07-13T00:00:00.000Z", updatedAt: "2026-07-13T00:00:00.000Z" };
}

export async function generateMetadata({ params }: CourseDetailPageProps): Promise<Metadata> {
  const { courseId } = await params;
  const course = await resolveCourse(courseId);
  return course ? { title: course.title, description: `${course.title} at ${course.institutionName}. Programme requirements, fee evidence and application guidance.` } : { title: "Course not found" };
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const { courseId } = await params;
  const course = await resolveCourse(courseId);
  if (!course) notFound();
  if (course.catalogue) return <><RecentlyViewedRecorder courseId={course.id} /><PublishedCourse offering={course.catalogue} /></>;
  return <><RecentlyViewedRecorder courseId={course.id} /><section className="content-hero course-detail-hero"><div className="section-shell"><nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/courses">Courses</Link><span>/</span><span aria-current="page">{course.title}</span></nav><span className="section-number">{course.institutionName}</span><h1>{course.title}</h1><p>{course.qualificationType.replaceAll("-", " ")} · {course.studyMode} · {course.city}, {course.province}</p></div></section><div className="section-shell article-layout"><article className="article-body"><div className="preview-notice"><AlertTriangle size={20} /><strong>Seeded planning example</strong><span>{COURSE_DATA_NOTICE}</span></div><h2>Course snapshot</h2><div className="detail-grid"><div className="detail-card" style={{ minHeight: "auto" }}><GraduationCap /><span className="card-kicker">Illustrative APS</span><h3>{course.apsRequired}+</h3></div><div className="detail-card" style={{ minHeight: "auto" }}><Clock3 /><span className="card-kicker">Duration</span><h3>{course.durationYears < 1 ? "Less than 1 year" : `${course.durationYears} years`}</h3></div><div className="detail-card" style={{ minHeight: "auto" }}><MapPin /><span className="card-kicker">Location</span><h3>{course.city}, {course.province}</h3></div></div><h2>About this programme</h2><p>{course.description}</p><h2>Application information</h2><p>{course.applicationDeadline ? <>The mock catalogue lists <strong>{new Date(`${course.applicationDeadline}T12:00:00`).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" })}</strong>. Confirm the live date with the institution.</> : "No deadline is listed in the mock catalogue. Check the institution’s current official application page."}</p></article><aside className="article-aside"><div className="aside-card"><h2>Prepare your application</h2><p>Confirm this planning example on the official site before applying.</p><ApplyLink type="course" id={courseId}/></div><div className="aside-card"><span className="data-chip">Planning example</span><h2 style={{ marginTop: "1rem" }}>Compare your profile</h2><p>Use the APS calculator to review your subjects against this route.</p><Link className="button button-primary" href="/aps-calculator" style={{ marginTop: "1rem" }}>Calculate APS</Link></div><div className="aside-card"><h2>Institution</h2><p>{course.institutionName}</p><Link className="text-link" href={`/institutions/${course.institutionId}`}>View institution →</Link></div><div className="aside-card"><CalendarDays /><h2>More options</h2><Link className="text-link" href="/courses">Return to courses →</Link></div></aside></div></>;
}
