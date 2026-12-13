import type { CatalogueOffering } from "../catalogue/model";
import { discoveryRow, matchesRoute } from "../catalogue/discovery";
import { fetchCatalogue, toCourse } from "../catalogue/client";
import { z } from "zod";
import { mockCourses } from "./course-data";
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
  province:z.string().max(80).catch(""), campus:z.string().max(150).catch(""), intake:z.string().max(20).catch(""),
  institution: z.string().max(100).catch(""),
  query: z.string().max(120).catch(""),
  field: z.string().max(80).catch(""),
  qualification: z.string().max(80).catch(""),
  aps: z.string().regex(/^$|^(?:[1-9]|[1-5][0-9]|60)$/).catch(""),
  studyMode: z.string().max(40).catch(""),
  duration: z.string().max(20).catch(""),
  sort: z.enum(allowedSorts).catch("best-match"),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
  pageSize: z.union([z.literal(12), z.literal(24), z.literal(48)]).catch(12),
  view: z.enum(allowedViews).catch("grid"),
});

export const defaultCourseSearchParams: CourseSearchParams = {
  province:"", campus:"", intake:"", institution:"", query: "", field: "", qualification: "", aps: "", studyMode: "", duration: "", sort: "best-match", page: 1, pageSize: 12, view: "grid",
};

export function sanitizeCourseSearch(value: string): string {
  return value.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
}

export function parseCourseSearchParams(params: URLSearchParams): CourseSearchParams {
  return paramsSchema.parse({
    province:params.get("province")??"",campus:params.get("campus")??"",intake:params.get("intake")??"",
    institution: params.get("institution") ?? "", query: sanitizeCourseSearch(params.get("q") ?? ""), field: params.get("field") ?? "", qualification: params.get("qualification") ?? "",
    aps: params.get("aps") ?? "", studyMode: params.get("mode") ?? "", duration: params.get("duration") ?? "", sort: params.get("sort") ?? "best-match",
    page: params.get("page") ?? 1, pageSize: Number(params.get("pageSize") ?? 12), view: params.get("view") ?? "grid",
  });
}

export function buildCoursesUrl(params: CourseSearchParams): string {
  const query = new URLSearchParams();
  for (const key of ["province","campus","intake"] as const) if(params[key]) query.set(key,params[key]);
  if (params.institution) query.set("institution",params.institution);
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
  if (course.durationYears===null) return false;
  if (value === "under-1") return course.durationYears < 1;
  if (value === "5-plus") return course.durationYears >= 5;
  return course.durationYears === Number(value);
}

export function filterAndSortCourses(params: CourseSearchParams, records: Course[] = mockCourses): Course[] {
  const query = sanitizeCourseSearch(params.query).toLowerCase();
  const aps = params.institution || !records.some((item)=>item.catalogue) ? Number(params.aps || 0) : 0;
  const filtered = records.filter((course) => {
    if (course.catalogue) return matchesRoute(discoveryRow(course.catalogue),params)
      && (!aps || (course.apsRequired!==null && course.apsRequired<=aps)) && durationMatches(course,params.duration);
    const haystack = `${course.title} ${course.institutionName} ${course.studyField} ${course.qualificationType} ${course.tags.join(" ")}`.toLowerCase();
    return (!params.institution || course.institutionId === params.institution) && (!query || haystack.includes(query)) && (!params.field || course.studyField === params.field) && (!params.qualification || course.qualificationType === params.qualification) && (!aps || course.apsRequired!==null && course.apsRequired <= aps) && (!params.studyMode || course.studyMode.toLowerCase().replaceAll(" ", "-") === params.studyMode) && durationMatches(course, params.duration);
  });
  return [...filtered].sort((a, b) => {
    if (params.sort === "lowest-aps") return (a.apsRequired??Infinity) - (b.apsRequired??Infinity);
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
  const validated = paramsSchema.parse(params);
  const query = new URLSearchParams(buildCoursesUrl(validated).split("?")[1]);
  query.set("pageSize",String(validated.pageSize));
  const response = await fetch(`/api/v1/catalogue/programmes?${query}`, { signal, headers: { Accept: "application/json" }, cache: "no-store" });
  const body = await response.json();
  if (!response.ok || !body.ok || !Array.isArray(body.data?.offerings)) throw new Error(body.error?.message ?? "The published catalogue could not be loaded.");
  return { courses: body.data.offerings.map(toCourse), total: body.data.total, page: body.data.page, pageSize: body.data.pageSize, totalPages: body.data.totalPages, isMockData: false };
}

export async function getCourseSuggestions(query: string, signal?: AbortSignal): Promise<CourseSuggestion[]> {
  const clean = sanitizeCourseSearch(query).toLowerCase();
  if (clean.length < 2) return [];
  const offerings = await fetchCatalogue(signal);
  const suggestions: CourseSuggestion[] = offerings.map((item) => ({ id: item.id, group: "Courses", label: item.name, query: item.name }));
  for (const [id, name] of new Map(offerings.map((item) => [item.institutionId, item.institutionName]))) suggestions.push({ id, group: "Institutions", label: name, query: name });
  return suggestions.filter((item) => item.label.toLowerCase().includes(clean)).slice(0, 10);
}
export async function getCourseStatistics(savedCount = 0, signal?: AbortSignal): Promise<CourseStatistics> {
  return courseStatistics(await fetchCatalogue(signal), savedCount);
}
export function courseStatistics(offerings:CatalogueOffering[],savedCount:number):CourseStatistics {
  return { totalCourses: offerings.length, institutionCount: new Set(offerings.map((item) => item.institutionId)).size, savedCourses: savedCount, recommendedCourses: 0, openApplications: offerings.filter((item) => item.application.status === "open").length };
}
export async function getRecommendedCourseFields(signal?: AbortSignal) {
  return courseFields(await fetchCatalogue(signal));
}
export function courseFields(offerings:CatalogueOffering[]) {
  return [...new Set(offerings.map((item) => item.studyField))].map((id) => ({ id, name: id.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase()), icon: "GraduationCap", courseCount: offerings.filter((item) => item.studyField === id).length }));
}
export async function getTopCourseInstitutions(signal?: AbortSignal) {
  return courseProviders(await fetchCatalogue(signal));
}
export function courseProviders(offerings:CatalogueOffering[]) {
  return [...new Map(offerings.map((item) => [item.institutionId, item])).values()].map((item) => ({ id: item.institutionId, slug: item.institutionId, name: item.institutionName, shortName: item.institutionId==="northern-cape-rural-tvet"?"NCR":item.institutionId.toUpperCase(), city: item.city, province: item.province, logo: "", courseCount: offerings.filter((row) => row.institutionId === item.institutionId).length }));
}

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
