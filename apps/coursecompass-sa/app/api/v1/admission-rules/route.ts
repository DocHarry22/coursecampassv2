import { apiError, apiSuccess, readJsonObject } from "@/lib/api-response";
import {
  admissionScoreRules,
  assessOfficialProgrammes,
  calculateAdmissionScore,
  officialProgrammeRequirements,
} from "@/lib/admission-rules";
import { isSubjectMarks, validateSubjectMarks } from "@/lib/coursecompass";

export const runtime = "edge";

export function GET(): Response {
  return apiSuccess({ rules: admissionScoreRules, programmeRequirements: officialProgrammeRequirements });
}

export async function POST(request: Request): Promise<Response> {
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const subjects = body.value.subjects;
  const subjectIssues = validateSubjectMarks(subjects);
  if (!isSubjectMarks(subjects) || subjectIssues.length) {
    return apiError(422, "VALIDATION_ERROR", "Add unique subject identifiers and percentage marks from 0 to 100.", subjectIssues.map((issue) => issue.message));
  }
  const ruleId = typeof body.value.ruleId === "string" ? body.value.ruleId : null;
  if (ruleId && !admissionScoreRules.some((rule) => rule.id === ruleId)) {
    return apiError(404, "RULE_NOT_FOUND", "That institution score rule was not found.");
  }
  const scores = ruleId
    ? [calculateAdmissionScore(ruleId, subjects)]
    : admissionScoreRules.map((rule) => calculateAdmissionScore(rule.id, subjects));
  return apiSuccess({ scores, programmeAssessments: assessOfficialProgrammes(subjects) });
}
