import { discoveryRow, matchesQuery, modeKey } from "../catalogue/discovery";
import { z } from "zod";
import type { Course, RecentSearch, SavedSearch, SearchFilters, SearchSort } from "./search-types";

export const defaultSearchFilters: SearchFilters = {
  contentType: "courses",
  online: false,
  qualificationLevel: "",
  aps: "",
  province: "",
  field: "",
  studyMode: "",
  maximumFees: "",
  deadline: "",
};

export const savedSearchFormSchema = z.object({
  name: z.string().trim().min(2, "Enter a name for this search.").max(60),
});

export type SavedSearchFormInput = z.infer<typeof savedSearchFormSchema>;

export function sanitizeSearchTerm(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

export function countActiveFilters(filters: SearchFilters): number {
  return [filters.institution,filters.campus,filters.qualification,filters.intake,filters.online, filters.qualificationLevel, filters.aps, filters.province, filters.field, filters.studyMode, filters.maximumFees, filters.deadline].filter(Boolean).length;
}

export function filterAndSortCourses(courses: readonly Course[], query: string, filters: SearchFilters, sort: SearchSort): Course[] {
  const needle = sanitizeSearchTerm(query).toLowerCase();
  const aps = filters.aps ? Number(filters.aps) : null;
  const maximumFees = filters.maximumFees ? Number(filters.maximumFees) : null;
  const deadline = filters.deadline ? new Date(filters.deadline).getTime() : null;

  const filtered = courses.filter((course) => {
    const haystack = `${course.title} ${course.institutionName} ${course.location} ${course.fields.join(" ")}`.toLowerCase();
    return (
      (course.catalogue ? matchesQuery(discoveryRow(course.catalogue),needle) : !needle || haystack.includes(needle)) &&
      (!filters.online || course.studyMode === "Online" || course.studyMode === "Hybrid") &&
      (!filters.qualificationLevel || course.qualificationLevel === filters.qualificationLevel) &&
      (!filters.institution || course.institutionId===filters.institution) &&
      (!filters.campus || course.catalogue?.campus===filters.campus) &&
      (!filters.qualification || course.catalogue?.qualificationType===filters.qualification) &&
      (!filters.intake || String(course.catalogue?.intakeYear)===filters.intake) &&
      // Keep the earlier minimum-score meaning on saved searches without a provider.
      (aps === null || (course.apsRequired!==null && (filters.institution ? course.apsRequired<=aps : course.apsRequired>=aps))) &&
      (!filters.province || course.province === filters.province) &&
      (!filters.field || course.catalogue?.studyField===filters.field || course.fields.some((field) => field.toLowerCase().includes(filters.field.toLowerCase()))) &&
      (!filters.studyMode || modeKey(course.studyMode) === modeKey(filters.studyMode)) &&
      (maximumFees === null || course.annualFees !== null && course.annualFees <= maximumFees) &&
      (deadline === null || new Date(course.deadline).getTime() <= deadline)
    );
  });

  return [...filtered].sort((left, right) => {
    if (sort === "aps") return (left.apsRequired??Infinity) - (right.apsRequired??Infinity) || right.matchPercentage - left.matchPercentage;
    if (sort === "fees") return (left.annualFees ?? Number.MAX_SAFE_INTEGER) - (right.annualFees ?? Number.MAX_SAFE_INTEGER);
    if (sort === "deadline") return (left.deadline||"9999").localeCompare(right.deadline||"9999");
    if (sort === "institution") return left.institutionName.localeCompare(right.institutionName);
    return right.matchPercentage - left.matchPercentage;
  });
}

export function addRecentSearch(items: readonly RecentSearch[], query: string, now = new Date().toISOString()): RecentSearch[] {
  const sanitized = sanitizeSearchTerm(query);
  if (!sanitized) return [...items];
  return [{ query: sanitized, searchedAt: now }, ...items.filter((item) => item.query.toLowerCase() !== sanitized.toLowerCase())].slice(0, 5);
}

export function toggleBookmarkIds(items: readonly string[], id: string): string[] {
  return items.includes(id) ? items.filter((item) => item !== id) : [...items, id];
}

export function nextMobileFilterDrawerState(current: boolean, action: "open" | "close" | "toggle"): boolean {
  if (action === "open") return true;
  if (action === "close") return false;
  return !current;
}

export function buildSearchUrl(query: string, filters: SearchFilters, sort: SearchSort): string {
  const params = new URLSearchParams();
  const sanitized = sanitizeSearchTerm(query);
  if (sanitized) params.set("q", sanitized);
  if (filters.online) params.set("online", "1");
  if (filters.qualificationLevel) params.set("level", filters.qualificationLevel.toLowerCase());
  for(const key of ["institution","campus","intake","qualification"] as const) if(filters[key]) params.set(key,filters[key]);
  if (filters.aps) params.set("aps", filters.aps);
  if (filters.province) params.set("province", filters.province);
  if (filters.field) params.set("field", filters.field);
  if (filters.studyMode) params.set("mode", filters.studyMode);
  if (filters.maximumFees) params.set("fees", filters.maximumFees);
  if (filters.deadline) params.set("deadline", filters.deadline);
  if (sort !== "relevance") params.set("sort", sort);
  const search = params.toString();
  return `/search${search ? `?${search}` : ""}`;
}

export function filtersFromSearchParams(params: URLSearchParams): SearchFilters {
  const level = params.get("level");
  const qualificationLevel = level === "undergraduate" ? "Undergraduate" : level === "postgraduate" ? "Postgraduate" : level==="vocational" ? "Vocational" : "";
  const aps = params.get("aps");
  const validAps = aps && /^(?:[1-9]|[1-5][0-9]|60)$/.test(aps) ? aps : "";
  const fees = params.get("fees");
  const maximumFees = ["40000", "60000", "80000", "100000"].includes(fees ?? "") ? fees as SearchFilters["maximumFees"] : "";
  return {
    contentType: "courses",
    online: params.get("online") === "1",
    qualificationLevel,
    aps: validAps,
    institution:params.get("institution")??"",campus:params.get("campus")??"",qualification:params.get("qualification")??"",intake:params.get("intake")??"",
    province: params.get("province") ?? "",
    field: params.get("field") ?? "",
    studyMode: params.get("mode") ?? "",
    maximumFees,
    deadline: params.get("deadline") ?? "",
  };
}

export function savedSearchFromForm(input: SavedSearchFormInput, query: string, filters: SearchFilters, id = crypto.randomUUID()): SavedSearch {
  const valid = savedSearchFormSchema.parse(input);
  return { id, name: valid.name, query: sanitizeSearchTerm(query), filters, createdAt: new Date().toISOString() };
}
