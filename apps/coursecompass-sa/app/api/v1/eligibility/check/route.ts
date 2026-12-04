import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import { isSubjectMarks, validateSubjectMarks } from "@/lib/coursecompass";
import { assessOffering } from "@/lib/catalogue/model";
import { getPublishedOffering } from "@/lib/catalogue/server";
export const runtime = "edge";
export async function POST(request: Request) {
  const body = await readJsonObject(request); if (!body.ok) return body.response;
  const { subjects, offeringId, qualificationSystem, bachelorsEntry } = body.value;
  if (!isSubjectMarks(subjects) || !subjects.length || subjects.length > 20 || validateSubjectMarks(subjects).length || typeof offeringId !== "string" || (qualificationSystem !== undefined && typeof qualificationSystem !== "string") || (bachelorsEntry !== undefined && typeof bachelorsEntry !== "boolean")) return apiError(422, "VALIDATION_ERROR", "Provide an offering ID, valid unique subjects, and valid qualification details.");
  try { const offering = await getPublishedOffering(offeringId); return offering ? apiSuccess(assessOffering(offering, subjects, { qualificationSystem: qualificationSystem as string | undefined, bachelorsEntry: bachelorsEntry as boolean | undefined })) : apiError(404, "OFFERING_NOT_FOUND", "That published offering was not found."); }
  catch { return apiError(503, "CATALOGUE_UNAVAILABLE", "The published catalogue is temporarily unavailable."); }
}
