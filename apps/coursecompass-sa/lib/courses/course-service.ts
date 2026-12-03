import { z } from "zod";
import { baseCourseStatistics, courseInstitutions, mockCourses, recommendedCourseFields } from "./course-data";
import type { ApiResponse, Course, CourseSearchParams, CourseSearchResponse, CourseStatistics, CourseSuggestion } from "./course-types";

export const courseQueryKeys = {
  all: ["courses"] as const,
  list: (params: CourseSearchParams) => [...courseQueryKeys.all, "list", params] as const,
  details: (id: string) => [...courseQueryKeys.all, "detail", id] as const,
  suggestions: (query: string) => [...courseQueryKeys.all, "suggestions", query] as const,
  statistics: ["courses", "statistics"] as const,
  fields: ["courses", "recommended-fields"] as const,
  institutions: ["courses", "top-institutions"] as const,
  saved: ["courses", "saved"] as const,
};

const allowedSorts = ["best-match", "highest-match", "lowest-aps", "lowest-fees", "earliest-deadline", "course-name", "institution-name"] as const;
const allowedViews = ["grid", "list"] as const;
const paramsSchema = z.object({
  query: z.string().max(120).catch(""),
  field: z.string().max(80).catch(""),
  qualification: z.string().max(80).catch(""),
  aps: z.string().regex(/^$|^(20|25|28|30|32|34|36|40)$/).catch(""),
  studyMode: z.string().max(40).catch(""),
  duration: z.string().max(20).catch(""),
  sort: z.enum(allowedSorts).catch("best-match"),
  page: z.coerce.number().int().min(1).max(104).catch(1),
  pageSize: z.union([z.literal(12), z.literal(24), z.literal(48)]).catch(12),
  view: z.enum(allowedViews).catch("grid"),
});

export const defaultCourseSearchParams: CourseSearchParams = {
  query: "", field: "", qualification: "", aps: "", studyMode: "", duration: "", sort: "best-match", page: 1, pageSize: 12, view: "grid",
};

export function sanitizeCourseSearch(value: string): string {
  return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
}

export function parseCourseSearchParams(params: URLSearchParams): CourseSearchParams {
  return paramsSchema.parse({
    query: sanitizeCourseSearch(params.get("q") ?? ""), field: params.get("field") ?? "", qualification: params.get("qualification") ?? "",
    aps: params.get("aps") ?? "", studyMode: params.get("mode") ?? "", duration: params.get("duration") ?? "", sort: params.get("sort") ?? "best-match",
    page: params.get("page") ?? 1, pageSize: Number(params.get("pageSize") ?? 12), view: params.get("view") ?? "grid",
  });
}

export function buildCoursesUrl(params: CourseSearchParams): string {
  const query = new URLSearchParams();
  if (params.query) query.set("q", sanitizeCourseSearch(params.query));
  if (params.field) query.set("field", params.field);
  if (params.qualification) query.set("qualification", params.qualification);
  if (params.aps) query.set("aps", params.aps);
  if (params.studyMode) query.set("mode", params.studyMode);
  if (params.duration) query.set("duration", params.duration);
  if (params.sort !== "best-match") query.set("sort", params.sort);
  if (params.page > 1) query.set("page", String(params.page));
  if (params.pageSize !== 12) query.set("pageSize", String(params.pageSize));
  if (params.view !== "grid") query.set("view", params.view);
  return `/courses${query.size ? `?${query.toString()}` : ""}`;
}

function durationMatches(course: Course, value: string): boolean {
  if (!value) return true;
  if (value === "under-1") return course.durationYears < 1;
  if (value === "5-plus") return course.durationYears >= 5;
  return course.durationYears === Number(value);
}

export function filterAndSortCourses(params: CourseSearchParams): Course[] {
  const query = sanitizeCourseSearch(params.query).toLowerCase();
  const aps = Number(params.aps || 0);
  const filtered = mockCourses.filter((course) => {
    const haystack = `${course.title} ${course.institutionName} ${course.studyField} ${course.qualificationType} ${course.tags.join(" ")}`.toLowerCase();
    return (!query || haystack.includes(query)) && (!params.field || course.studyField === params.field) && (!params.qualification || course.qualificationType === params.qualification) && (!aps || course.apsRequired <= aps) && (!params.studyMode || course.studyMode.toLowerCase().replaceAll(" ", "-") === params.studyMode) && durationMatches(course, params.duration);
  });
  return [...filtered].sort((a, b) => {
    if (params.sort === "lowest-aps") return a.apsRequired - b.apsRequired;
    if (params.sort === "lowest-fees") return (a.annualFees ?? Number.MAX_SAFE_INTEGER) - (b.annualFees ?? Number.MAX_SAFE_INTEGER);
    if (params.sort === "earliest-deadline") return (a.applicationDeadline ?? "9999").localeCompare(b.applicationDeadline ?? "9999");
    if (params.sort === "course-name") return a.title.localeCompare(b.title);
    if (params.sort === "institution-name") return a.institutionName.localeCompare(b.institutionName);
    return a.title.localeCompare(b.title);
  });
}

function abortableDelay(signal?: AbortSignal, ms = 180): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(timeout); reject(new DOMException("Request cancelled", "AbortError")); }, { once: true });
  });
}

export async function getCourses(params: CourseSearchParams, signal?: AbortSignal): Promise<CourseSearchResponse> {
  await abortableDelay(signal);
  const validated = paramsSchema.parse(params);
  const matches = filterAndSortCourses(validated);
  const total = matches.length;
  const totalPages = Math.max(1, Math.ceil(total / validated.pageSize));
  const page = Math.min(validated.page, totalPages);
  const start = (page - 1) * validated.pageSize;
  const courses = matches.slice(start, start + validated.pageSize);
  return { courses, total, page, pageSize: validated.pageSize, totalPages, isMockData: true };
}

export async function getCourseSuggestions(query: string, signal?: AbortSignal): Promise<CourseSuggestion[]> {
  await abortableDelay(signal, 120);
  const clean = sanitizeCourseSearch(query).toLowerCase();
  if (clean.length < 2) return [];
  const suggestions: CourseSuggestion[] = [
    ...mockCourses.map((course) => ({ id: `course-${course.id}`, group: "Courses" as const, label: course.title, query: course.title })),
    ...courseInstitutions.map((institution) => ({ id: `institution-${institution.id}`, group: "Institutions" as const, label: institution.name, query: institution.name })),
    ...recommendedCourseFields.map((field) => ({ id: `field-${field.id}`, group: "Study fields" as const, label: field.name, query: field.name, field: field.id })),
    ...["Bachelor’s Degree", "Diploma", "Higher Certificate", "Master’s Degree", "Short Course"].map((label) => ({ id: `qualification-${label}`, group: "Qualifications" as const, label, query: label })),
  ];
  return suggestions.filter((item) => item.label.toLowerCase().includes(clean)).slice(0, 10);
}

export async function getCourseStatistics(savedCount?: number, signal?: AbortSignal): Promise<CourseStatistics> {
  await abortableDelay(signal, 140);
  return { ...baseCourseStatistics, savedCourses: savedCount ?? 0 };
}

export async function getRecommendedCourseFields(signal?: AbortSignal) { await abortableDelay(signal, 150); return recommendedCourseFields.map((field) => ({ ...field, courseCount: mockCourses.filter((course) => course.studyField === field.id).length })); }
export async function getTopCourseInstitutions(signal?: AbortSignal) { await abortableDelay(signal, 150); return courseInstitutions.map((institution) => ({ ...institution, courseCount: mockCourses.filter((course) => course.institutionId === institution.id).length })).sort((a, b) => b.courseCount - a.courseCount).slice(0, 5); }

export function mapCourseServiceError(error: unknown): string {
  if (error instanceof DOMException && error.name === "AbortError") return "Request cancelled";
  if (error instanceof z.ZodError) return "Some course filters were invalid and could not be applied.";
  return error instanceof Error ? error.message : "The course catalogue is temporarily unavailable.";
}

export async function getSavedCourseRecords(): Promise<Array<{ id: string; itemId: string }>> {
  const response = await fetch("/api/v1/me", { headers: { Accept: "application/json" } });
  const body = await response.json() as ApiResponse<{ favourites: Array<{ id: string; itemType: string; itemId: string }> }>;
  if (!response.ok || !body.ok || !body.data) throw new Error(body.error?.message ?? "Saved courses could not be loaded.");
  return body.data.favourites.filter((item) => item.itemType === "programme").map(({ id, itemId }) => ({ id, itemId }));
}

export async function saveCourse(courseId: string): Promise<{ id: string; itemId: string }> {
  const response = await fetch("/api/v1/me/favourites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemType: "programme", itemId: courseId }) });
  const body = await response.json() as ApiResponse<{ id: string; itemId: string }>;
  if (!response.ok || !body.ok || !body.data) throw new Error(body.error?.message ?? "Course could not be saved.");
  return body.data;
}

export async function removeSavedCourse(favouriteId: string): Promise<void> {
  const response = await fetch("/api/v1/me/favourites", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: favouriteId }) });
  const body = await response.json() as ApiResponse<{ deleted: boolean }>;
  if (!response.ok || !body.ok) throw new Error(body.error?.message ?? "Course could not be removed.");
}
