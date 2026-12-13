import { assessWithBreakdown, sourceReviewDue, type CatalogueOffering, type EligibilityContext } from "./model";
import { admissionScoreRules, admissionSourceStatus } from "../admission-rules";
import { getSubjectDefinition, type SubjectMark } from "../coursecompass";

export const comparisonId = (kind:string) => kind==="courses" ? "course_comparison" :
  kind==="intakes" ? "intake_comparison" : null;
export type Kind = "courses"|"intakes";
export type Choice = Pick<CatalogueOffering,"id"|"name"|"institutionId"|"institutionName"|"campus"|"studyMode"|"intakeYear">;
export type TrayAccess = { courses:boolean; intakes:boolean; storageKey:string|null };
export type Selection = {offering:CatalogueOffering; hold:string|null};
export type Marks = EligibilityContext & {subjects: SubjectMark[]};
export const maxChoices=4;

export function selectIds(ids:string[],id:string,replace?:string) {
  if (replace) return ids.includes(id) ? ids : ids.map(old=>old===replace?id:old);
  if (ids.includes(id)) return ids.filter(value=>value!==id);
  return ids.length<maxChoices?[...ids,id]:ids;
}

// Never use an institution-wide method as a substitute for a different faculty or cycle.
export function scopeIssue(row:CatalogueOffering,reviewed:CatalogueOffering|undefined,now=new Date()) {
  const criteria=row.requirements;
  if (criteria.ruleId===null) return criteria.entry;
  const method=admissionScoreRules.find(rule=>rule.id===criteria.ruleId);
  if(!reviewed || reviewed.id!==row.id || reviewed.programmeId!==row.programmeId ||
    reviewed.institutionId!==row.institutionId || reviewed.studyField!==row.studyField ||
    reviewed.officialProgrammeCode!==row.officialProgrammeCode || reviewed.qualificationType!==row.qualificationType || reviewed.intakeYear!==row.intakeYear ||
    reviewed.campus!==row.campus || reviewed.studyMode!==row.studyMode || reviewed.requirements.ruleId!==criteria.ruleId ||
    !method || method.institutionId!==row.institutionId || method.source.academicYear!==row.intakeYear ||
    !row.sources.some(s=>s.kind==="requirements" && s.year===row.intakeYear && s.accessMethod!=="unavailable") ||
    row.confidence?.requirements==="provider context")
    return "No matching score rule and entry evidence for this exact programme, campus and year. Confirm with the provider.";
  if(sourceReviewDue(row,now) || admissionSourceStatus(method.source,now)!=="checked" || method.confidence!=="verified")
    return "The programme or score method needs a fresh source check.";
  return null;
}
export function comparisonFit({offering,hold}:Selection,marks:Marks|null) {
  if(hold || !marks) return null;
  const result=assessWithBreakdown(offering,marks.subjects,marks);
  const unknown=marks.subjects.some(s=>!getSubjectDefinition(s.subjectId));
  if(unknown) return {...result, status:"more_information_needed",scoreComplete:false,
    missingInformation:["Confirm the credit value of unrecognised subjects with the provider.",...result.missingInformation]};
  return result;
}
export const verdict=(result:ReturnType<typeof comparisonFit>)=>result?.status==="minimums_appear_met"?
  "Meets recorded minimums":result?.status==="minimums_not_met"?"Below a recorded minimum":"Needs confirmation";
