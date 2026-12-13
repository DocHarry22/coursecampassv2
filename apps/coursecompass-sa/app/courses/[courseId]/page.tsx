import {Tray} from "@/app/compare/Tray";
import {trayForPage} from "@/lib/catalogue/comparison-server";
import { buildCoursesUrl, parseCourseSearchParams } from "@/lib/courses/course-service";
import { FeatureSection } from "@/app/components/access/FeatureSection";
import { getPublishedOffering } from "@/lib/catalogue/server";
import { toCourse } from "@/lib/catalogue/client";
import { PublishedCourse } from "@/app/components/catalogue/PublishedCourse";
import type { Metadata } from "next";
import { PlanningCourse } from "@/app/components/catalogue/PlanningCourse";
import { notFound } from "next/navigation";
import { findMockCourse } from "@/lib/courses/course-data";
import { searchCoursesData } from "@/lib/search/search-data";
import type { Course } from "@/lib/courses/course-types";
import { RecentlyViewedRecorder } from "./RecentlyViewedRecorder";

interface CourseDetailPageProps { searchParams:Promise<{from?:string|string[]}>; params: Promise<{ courseId: string }> }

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
  return course ? { alternates: { canonical: "/courses/"+encodeURIComponent(course.id) }, title: course.title, description: `${course.title} at ${course.institutionName}. Programme requirements, fee evidence and application guidance.` } : { title: "Course not found" };
}

export default async function CourseDetailPage({ params,searchParams }: CourseDetailPageProps) {
  const {from}=await searchParams;
  const returnTo=typeof from==="string" && from.startsWith("/courses?") ?
    buildCoursesUrl(parseCourseSearchParams(new URLSearchParams(from.slice(9)))) : "/courses";
  const { courseId } = await params;
  const course = await resolveCourse(courseId);
  if (!course) notFound();
  if (course.catalogue) {
    const access=await trayForPage();
    return <Tray access={access}><RecentlyViewedRecorder courseId={course.id} /><PublishedCourse returnTo={returnTo} offering={course.catalogue} />{!access && <FeatureSection id="course_comparison"/>}</Tray>;
  }
  return <><RecentlyViewedRecorder courseId={course.id} /><PlanningCourse course={course} /><FeatureSection id="course_comparison"/></>;
}
