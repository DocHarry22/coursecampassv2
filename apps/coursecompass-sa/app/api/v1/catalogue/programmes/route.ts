import { apiError, apiSuccess } from "@/lib/api-response";
import { getPublishedOfferings } from "@/lib/catalogue/server";
import { toCourse } from "@/lib/catalogue/client";
import { filterAndSortCourses, parseCourseSearchParams } from "@/lib/courses/course-service";
export const runtime = "edge";
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const filters = parseCourseSearchParams(params);
    const matches = filterAndSortCourses(filters, (await getPublishedOfferings()).map(toCourse)).filter((row) => (!params.get("institution") || row.institutionId === params.get("institution")) && (!params.get("intake") || String(row.intakeYear) === params.get("intake")));
    const requestedSize = Number(params.get("pageSize") ?? 100);
    const pageSize = Number.isInteger(requestedSize) && requestedSize > 0 && requestedSize <= 100 ? requestedSize : 100;
    const totalPages = Math.max(1, Math.ceil(matches.length / pageSize));
    const page = Math.min(filters.page, totalPages);
    const offerings = matches.slice((page - 1) * pageSize, page * pageSize).map((row) => row.catalogue!);
    return apiSuccess({ offerings, total: matches.length, page, pageSize, totalPages, nextPage: page < totalPages ? page + 1 : null, scope: "Published intake-specific programme offerings. Engineering 2027: NWU, UP, UJ and Wits. APS filtering requires an institution.", generatedAt: new Date().toISOString() });
  } catch { return apiError(503, "CATALOGUE_UNAVAILABLE", "The published catalogue is temporarily unavailable. Please try again."); }
}
