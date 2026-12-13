import { z } from "zod";
import { admissionScoreRules, admissionSourceStatus, calculateAdmissionScore } from "../admission-rules";
import type { SubjectMark } from "../coursecompass";

const https = z.string().url().refine((value) => value.startsWith("https://"));
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const offeringSchema = z.object({
  catalogueVersion: z.literal(1), id: z.string().min(1).max(150), programmeId: z.string().min(1),
  name: z.string().min(1).max(200), institutionId: z.string().min(1), institutionName: z.string().min(1),
  campus: z.string().min(1), province: z.string().min(1), city: z.string().min(1),
  qualificationType: z.string().min(1), durationYears: z.number().positive().nullable(), studyMode: z.enum(["Full-time", "Part-time", "Online", "Hybrid", "Apprenticeship"]),
  intakeYear: z.number().int().min(2026), studyField: z.string().min(1), description: z.string(),
  officialCourseUrl: https, reviewedOn: date, officialProgrammeCode: z.string().nullable(),
  historicalIdentifiers: z.array(z.object({ year: z.number().int(), programmeCode: z.string(), curriculumCode: z.string() })),
  confidence: z.object({
    qualification:z.literal("verified"), intake:z.literal("verified"), mode:z.literal("verified"),
    requirements:z.enum(["verified","provider context"]), location:z.enum(["verified","provider context"]),
    fees:z.enum(["verified","unknown"]), deadline:z.enum(["verified","unknown"]),
    code:z.enum(["verified","unknown"]), duration:z.enum(["verified","unknown"])
  }).optional(),
  requirements: z.union([z.object({ruleId:z.null(), minimumAps:z.null(), subjects:z.array(z.never()).max(0),
    entry:z.string().trim().min(10), selectionNotes:z.array(z.string()).min(1)}), z.object({ ruleId: z.string(), minimumAps: z.number().nonnegative(), qualificationSystems: z.array(z.string()),
    subjects: z.array(z.object({ subjectId: z.string(), alternativeSubjectIds: z.array(z.string()).optional(), minimumPercentage: z.number().min(0).max(100) })),
    languageMinimum: z.number().min(0).max(100), acceptedLanguages: z.array(z.string()).min(1), requiresBachelorsEntry: z.boolean(), selectionNotes: z.array(z.string()).default([]) })]),
  fees: z.object({ year: z.number().int(), publishedEstimateCents: z.number().int().nonnegative().nullable(), publishedRange: z.object({minCents:z.number().int().nonnegative(),maxCents:z.number().int().nonnegative()}).optional(), scope: z.string(),
    inclusions: z.string(), quoteUrl: https, sourceUrl: https,
    scenario: z.object({ year: z.number().int(), minCents: z.number().int().nonnegative(), maxCents: z.number().int().nonnegative(), assumption: z.string() }).nullable() }),
  application: z.object({ status: z.enum(["open", "closed", "unknown"]), checkedOn: date, informationUrl: https, closingDate: date.nullable(), statusBasis:z.string().optional() }),
  sources: z.array(z.object({ kind: z.enum(["requirements", "fees", "applications", "identity", "historical"]), title: z.string(), url: https, year: z.number().int().nullable(), checkedOn: date, section: z.string(), accessMethod:z.enum(["direct","indexed","unavailable"]).optional() })).min(1),
}).refine((value) => !value.fees.scenario || value.fees.scenario.minCents <= value.fees.scenario.maxCents, "Invalid fee range")
  .refine((value) => !value.fees.publishedRange || value.fees.publishedRange.minCents <= value.fees.publishedRange.maxCents, "Invalid published fee range")
  .refine(value=> value.requirements.ruleId === null ?
    value.studyMode==="Apprenticeship" && value.qualificationType==="artisan-trade" && !!value.confidence :
    value.durationYears !== null && value.studyMode!=="Apprenticeship", "Invalid study route.")
  .refine((value)=>value.requirements.ruleId===null || admissionScoreRules.some((rule)=>rule.id===value.requirements.ruleId && rule.institutionId===value.institutionId), "The score rule must belong to the offering institution.")
  .refine((value)=>(value.confidence?.fees==="unknown" && !value.fees.scenario && value.fees.publishedEstimateCents===null && !value.fees.publishedRange ? ["requirements","applications"] : ["requirements","fees","applications"]).every((kind)=>value.sources.some((source)=>source.kind===kind)), "Requirements, fees and application source groups are required.");
export type CatalogueOffering = z.infer<typeof offeringSchema>;
export type OfferingIdentity = Pick<CatalogueOffering,"institutionId"|"campus"|"studyMode"|"intakeYear"|"programmeId"|"name"|"officialProgrammeCode">;
export function offeringKeys(row:OfferingIdentity) {
  const normal = (v:string | number) => String(v).trim().replace(/\s+/g," ").toLowerCase();
  const scope = [row.institutionId,row.campus,row.studyMode,row.intakeYear].map(normal);
  return [row.programmeId,row.name,row.officialProgrammeCode].flatMap((value,i)=>
    value && normal(value) ? [JSON.stringify([...scope,i,normal(value)])] : []);
}
export type EligibilityContext = { qualificationSystem?: string; bachelorsEntry?: boolean };
export function sourceReviewDue(offering: CatalogueOffering, now = new Date()) {
  const age = now.getTime() - Date.parse(offering.reviewedOn + "T00:00:00Z");
  return !Number.isFinite(age) || age < 0 || age > 90 * 86400000;
}
export function formatRand(cents: number) { return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(cents / 100); }
export function feeLabel(offering: CatalogueOffering) { const fee = offering.fees.scenario; return fee ? `${formatRand(fee.minCents)}–${formatRand(fee.maxCents)} (${fee.year} planning estimate)` : "Fee amount unverified — request an official quotation"; }
export function feeBaselineLabel(offering: CatalogueOffering) {
  const {publishedRange:range,publishedEstimateCents:amount,year}=offering.fees;
  return range ? `${formatRand(range.minCents)}–${formatRand(range.maxCents)} (${year} published range)` : amount !== null ? `${formatRand(amount)} (${year} published baseline)` : "No numerical baseline has been verified.";
}
export function assessOffering(offering: CatalogueOffering, subjects: readonly SubjectMark[], context: EligibilityContext = {}, now = new Date()) {
  // Keep the public single-offering API unchanged. Only local comparisons need individual marks.
  const {breakdown: _breakdown,...assessment}=assessWithBreakdown(offering,subjects,context,now);
  return assessment;
}
export function assessWithBreakdown(offering: CatalogueOffering, subjects: readonly SubjectMark[], context: EligibilityContext = {}, now = new Date()) {
  const missing: string[] = [], gaps: string[] = [], met: string[] = [];
  const criteria = offering.requirements;
  if (criteria.ruleId === null) {
    const note = "No automated score for this trade. Confirm eligibility with the provider.";
    return {id:offering.id,offering,status:"more_information_needed",score:null,scoreComplete:false,
      requirementsMet:met,requirementsNotMet:gaps,missingInformation:[note],explanations:[criteria.entry,note],
      admissionGuaranteed:false,breakdown:[],scoreName:"Provider assessment",calculationExplanation:note,warnings:criteria.selectionNotes,
      applicationStatus:offering.application.status,applicationCheckedOn:offering.application.checkedOn,notice:note};
  }
  const languages = subjects.filter((item) => ["home-language", "first-additional-language"].includes(item.subjectId));
  const languageLabel = criteria.acceptedLanguages.join(" or ");
  const identified = languages.filter((item) => criteria.acceptedLanguages.some((name) => (item.subjectName ?? "").toLowerCase().split(/\W+/).includes(name.toLowerCase())));
  const selectedRequirements = criteria.subjects.map((requirement) => ({ requirement, result: subjects.filter((item) => [requirement.subjectId,...(requirement.alternativeSubjectIds ?? [])].includes(item.subjectId)).sort((a,b)=>b.mark-a.mark)[0] }));
  const requiredIds = [...identified.map((item)=>item.subjectId),...selectedRequirements.flatMap(({result})=>result?[result.subjectId]:[])];
  const score = calculateAdmissionScore(criteria.ruleId, subjects, requiredIds);
  const ruleNeedsReview = score.rule.confidence !== "verified" || admissionSourceStatus(score.rule.source,now) === "review_due";
  if (ruleNeedsReview) missing.push("The institution's score method needs review before relying on this result.");
  if (sourceReviewDue(offering, now)) missing.push("The admission source needs a new review.");
  if (!context.qualificationSystem) missing.push("Confirm your school qualification system (NSC/IEB for this rule).");
  else if (!criteria.qualificationSystems.includes(context.qualificationSystem)) missing.push("This rule does not cover your qualification system; ask the institution for assessment.");
  if (!score.isComplete || score.score === null) missing.push("Add all subjects required for the institution's APS calculation.");
  else if (score.score < criteria.minimumAps) gaps.push(`APS ${score.score} is below the recorded minimum of ${criteria.minimumAps}.`);
  else met.push(`APS ${score.score} meets the recorded minimum of ${criteria.minimumAps}.`);
  for (const {requirement,result} of selectedRequirements) {
    const label = [requirement.subjectId,...(requirement.alternativeSubjectIds ?? [])].map((id)=>id.replaceAll("-", " ")).join(" or ");
    if (!result) missing.push(`Add ${label}.`);
    else if (result.mark < requirement.minimumPercentage) gaps.push(`${label}: ${result.mark}%; at least ${requirement.minimumPercentage}% required.`);
    else met.push(`${label}: ${result.mark}% (minimum ${requirement.minimumPercentage}%).`);
  }
  const actualNames=languages.map((item)=>(item.subjectName??"").toLowerCase().replace(/ (home|first additional) language$/, ""));
  if (actualNames.length===2 && actualNames[0] && actualNames[0]===actualNames[1]) missing.push("Check the language entries: the same language cannot be both HL and FAL.");
  if (identified.some((item) => item.mark >= criteria.languageMinimum)) met.push(`Recorded language minimum of ${criteria.languageMinimum}% met; confirm the programme's language of instruction.`);
  else if (!languages.length || languages.some((item) => !item.subjectName || /^(other|home language|first additional language)/i.test(item.subjectName))) missing.push(`Identify your actual ${languageLabel} language results and HL/FAL level.`);
  else gaps.push(`An accepted ${languageLabel} HL/FAL result of ${criteria.languageMinimum}% is required.`);
  if (criteria.requiresBachelorsEntry) {
    if (context.bachelorsEntry === undefined) missing.push("Confirm that your certificate grants admission to bachelor's studies.");
    else if (!context.bachelorsEntry) gaps.push("A bachelor's-entry certificate or appropriate exemption is required.");
    else met.push("Bachelor's-entry status confirmed by you.");
  }
  const unsupported = Boolean(context.qualificationSystem && !criteria.qualificationSystems.includes(context.qualificationSystem));
  if (unsupported) { gaps.length = 0; met.length = 0; }
  const status = !context.qualificationSystem || unsupported || ruleNeedsReview || sourceReviewDue(offering, now) ? "more_information_needed" : gaps.length ? "minimums_not_met" : missing.length ? "more_information_needed" : "minimums_appear_met";
  return { id: offering.id, offering, status, score: unsupported ? null : score.score, scoreComplete: !unsupported && score.isComplete, requirementsMet: met, requirementsNotMet: gaps, missingInformation: missing,
    explanations: [...gaps, ...missing, ...met], admissionGuaranteed: false,
    breakdown: unsupported ? [] : score.breakdown, scoreName:score.rule.scoreName, calculationExplanation: score.explanation, warnings: [...score.warnings,...criteria.selectionNotes], applicationStatus: offering.application.status, applicationCheckedOn: offering.application.checkedOn,
    notice: "This compares recorded academic minimums. It is not an admission offer. Ranking, capacity, final results and other institutional conditions apply." };
}
