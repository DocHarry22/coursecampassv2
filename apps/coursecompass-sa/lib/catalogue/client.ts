import { offeringSchema, type CatalogueOffering } from "./model";
import type { Course } from "../courses/course-types";
export async function fetchCatalogue(signal?: AbortSignal): Promise<CatalogueOffering[]> {
  const records: CatalogueOffering[] = [];
  let page: number | null = 1;
  while (page !== null) {
    if (page > 1000) throw new Error("The catalogue pagination needs review.");
    const response: Response = await fetch(`/api/v1/catalogue/programmes?page=${page}&pageSize=100`, { signal, headers: { Accept: "application/json" }, cache: "no-store" });
    const body: {ok:boolean;data?:{offerings:unknown[];nextPage?:number|null};error?:{message?:string}} = await response.json();
    if (!response.ok || !body.ok || !Array.isArray(body.data?.offerings)) throw new Error(body.error?.message ?? "The published catalogue could not be loaded.");
    records.push(...body.data.offerings.map((value: unknown) => offeringSchema.parse(value)));
    const next: number | null | undefined = body.data.nextPage;
    if (next !== null && next !== undefined && (!Number.isInteger(next) || next <= page)) throw new Error("The catalogue pagination needs review.");
    page = next ?? null;
  }
  return records;
}

export function toCourse(offering: CatalogueOffering): Course {
  return { id: offering.id, slug: offering.id, title: offering.name, description: offering.description, institutionId: offering.institutionId,
    institutionName: offering.institutionName, institutionLogo: "", campusImage: "/og-public.png", campusName: offering.campus, city: offering.city,
    province: offering.province, studyField: offering.studyField, qualificationType: offering.qualificationType, durationYears: offering.durationYears,
    studyMode: offering.studyMode, apsRequired: offering.requirements.minimumAps, annualFees: offering.fees.scenario ? offering.fees.scenario.maxCents / 100 : null,
    applicationDeadline: offering.application.closingDate, applicationsOpen: offering.application.status === "open", status: "Source checked",
    matchPercentage: 0, tags: [offering.studyField, `${offering.intakeYear}`], intakeYear: offering.intakeYear, accreditation: "Confirm programme-specific accreditation with the institution.",
    isBookmarked: false, createdAt: offering.reviewedOn, updatedAt: offering.reviewedOn, catalogue: offering };
}
