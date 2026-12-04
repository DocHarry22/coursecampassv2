import { getPublishedOffering } from "@/lib/catalogue/server";
import { getFunding } from "@/lib/funding/server";
import { institutions, programmes } from "@/lib/coursecompass";
import { courseInstitutions, findMockCourse } from "@/lib/courses/course-data";
import { searchCoursesData } from "@/lib/search/search-data";
import { commonApplicationSteps, institutionDestinations } from "./destinations";
import { officialHttps, type ApplicationSelection, type GuidedTarget } from "./model";

const commonDocuments = ["Identity document or passport, as required by the provider", "Latest school results or qualification certificate", "Previous tertiary academic records, if applicable", "Any additional documents specified by the official application"];
function institutionalTarget(s: ApplicationSelection, institutionId: string, title: string, cycle = "current", warning = "", code: string | null = null): GuidedTarget {
  const d = institutionDestinations[institutionId], url = officialHttps(d?.url);
  return { selection: s, title, provider: d?.name ?? institutions.find(x => x.id === institutionId)?.name ?? "Provider to be confirmed", institutionId, cycle, url, informationUrl: officialHttps(d?.informationUrl), destinationKind: url ? d.kind : "unavailable", status: "unconfirmed", checkedOn: null, warning: warning || "The current programme availability and exact application code must be confirmed on the official website.", programmeCode: code, steps: [...(d?.steps ?? []), ...commonApplicationSteps], documents: commonDocuments, checklistComplete: false, applicationMode: "guided_redirect" };
}
export async function resolveGuidedTarget(s: ApplicationSelection): Promise<GuidedTarget | null> {
  if (s.type === "funding") {
    const f = await getFunding(s.id); if (!f) return null;
    const w = s.windowId ? f.windowStates.find(w => w.id === s.windowId) : f.windowStates[0]; if (!w) return null;
    // These reviewed routes explicitly instruct applicants to use Wits self-service;
    // retain the award-specific document as evidence instead of sending users to a PDF to sign in.
    const isWitsRegistration = ["cc-funding-wits-wraf", "cc-funding-wits-transitional"].includes(f.id);
    const url = officialHttps(isWitsRegistration ? "https://self-service.wits.ac.za/" : f.applicationUrl);
    const indirect = !isWitsRegistration && !/^https:\/\/my\.nsfas\.org\.za(?:\/|$)/.test(f.applicationUrl);
    const warning = /automatic|assessment/.test(f.applicationMode) ? "This award uses assessment rather than a separate open application. Read the institution's instructions; opening them does not request or secure an award." : /nomination|invitation/.test(f.applicationMode) ? "This route requires nomination or invitation. Follow the institution's instructions; it is not a general open application." : f.fundingType === "student_loan" ? "This is repayable finance. Apply or request a personalised quote directly with the lender; CourseCompass makes no credit decision." : "Funding conditions, qualification approval and the current application window must be confirmed with the provider.";
    return { selection: { ...s, windowId: w.id }, title: f.name, provider: f.provider, institutionId: f.institutionIds.length === 1 ? f.institutionIds[0] : null, cycle: String(f.fundingYear ?? f.targetYear), url, informationUrl: officialHttps(f.officialSourceUrl), destinationKind: url ? indirect ? "instructions" : "portal" : "unavailable", status: w.status, checkedOn: f.checkedOn, warning, programmeCode: null, steps: [...f.steps, ...commonApplicationSteps], documents: [...new Set([...f.documents, ...(f.documentsComplete ? [] : commonDocuments)])], checklistComplete: f.documentsComplete, applicationMode: f.applicationMode };
  }
  if (s.windowId) return null;
  if (s.type === "institution") {
    const id = Object.keys(institutionDestinations).find(id => id === s.id || institutions.some(x => x.id === id && x.slug === s.id) || courseInstitutions.some(x => x.id === id && x.slug === s.id));
    if (id) return institutionalTarget({ ...s, id }, id, `Study application at ${institutionDestinations[id].name}`);
    const pending = institutions.find(x => x.id === s.id || x.slug === s.id);
    return pending ? institutionalTarget({ ...s, id: pending.id }, pending.id, pending.name) : null;
  }
  if (s.type === "programme") {
    const p = programmes.find(p => p.id === s.id || p.slug === s.id); if (!p) return null;
    return institutionalTarget({ ...s, id: p.id }, p.institutionId, p.name, "current", "This is an illustrative pathway. Its current qualification name, code, requirements and availability have not been verified; confirm them before applying.");
  }
  if (s.id.startsWith("cc-")) {
    const p = await getPublishedOffering(s.id); if (!p) return null;
    const t = institutionalTarget(s, p.institutionId, p.name, String(p.intakeYear), p.application.statusBasis, p.officialProgrammeCode);
    if (!t.url) { t.url = officialHttps(p.application.informationUrl); t.destinationKind = t.url ? "instructions" : "unavailable"; }
    t.informationUrl = officialHttps(p.application.informationUrl); t.status = p.application.status; t.checkedOn = p.application.checkedOn;
    return t;
  }
  const baseId = s.id.replace(/-catalogue-\d+$/, ""), mock = findMockCourse(baseId), legacy = searchCoursesData.find(x => x.id === baseId);
  if (!mock && !legacy) return null;
  const id = mock?.institutionId ?? legacy!.institutionId;
  return institutionalTarget({ ...s, id: mock?.id ?? legacy!.id }, id, mock?.title ?? legacy!.title, "current", "This is a planning example. Current requirements, intake, programme code and availability must be confirmed with the institution.");
}
