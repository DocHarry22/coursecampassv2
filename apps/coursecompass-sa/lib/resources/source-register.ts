import { admissionScoreRules, admissionSourceStatus } from "@/lib/admission-rules";
import { getPublishedOfferings } from "@/lib/catalogue/server";
import { getFundingRecords } from "@/lib/funding/server";
import { getPublishedResources } from "./published";

export const sourceGroups = {
  library: "Resource library",
  admissions: "Admission scores",
  courses: "Published courses",
  funding: "Funding",
} as const;

export type SourceGroup = keyof typeof sourceGroups;

type Evidence = {
  group: SourceGroup;
  record: string;
  recordHref: string;
  sourceTitle: string;
  publisher: string;
  url: string;
  scope: string;
  year?: number | null;
  checkedOn: string;
  status: string;
};

const courseUses = {
  identity: "Programme details",
  requirements: "Entry requirements",
  fees: "Fees",
  applications: "Applications",
  historical: "Historical reference",
};

export async function getSourceRegister(group: SourceGroup | "") {
  const rows: Evidence[] = [];
  const unavailable: SourceGroup[] = [];
  const [library, courses, funding] = await Promise.allSettled([
    !group || group === "library" ? getPublishedResources() : Promise.resolve([]),
    !group || group === "courses" ? getPublishedOfferings() : Promise.resolve([]),
    !group || group === "funding" ? getFundingRecords() : Promise.resolve([]),
  ]);

  if (library.status === "fulfilled") {
    rows.push(...library.value.filter(({ sourceUrl }) => sourceUrl.startsWith("https:")).map((resource): Evidence => ({
      group: "library", record: resource.title, recordHref: `/resources/${resource.id}`,
      sourceTitle: resource.title, publisher: resource.publisher, url: resource.sourceUrl,
      scope: resource.type, year: resource.year, checkedOn: resource.checkedOn,
      status: resource.archived ? "Archived edition" : resource.communityReviewed ? "Community reviewed" : "Source checked",
    })));
  } else {
    unavailable.push("library");
  }
  if (!group || group === "admissions") {
    rows.push(...admissionScoreRules.map((rule): Evidence => ({
      group: "admissions", record: rule.scoreName, recordHref: `/resources/methodology#${rule.id}`,
      sourceTitle: rule.source.title, publisher: rule.source.organisation, url: rule.source.url,
      scope: rule.source.pageOrSection, year: rule.source.academicYear, checkedOn: rule.source.lastVerifiedAt,
      status: rule.confidence === "pending_verification" ? "Pending confirmation"
        : admissionSourceStatus(rule.source) === "review_due" ? "Review due" : "Source checked",
    })));
  }

  if (courses.status === "fulfilled") {
    rows.push(...courses.value.flatMap((offering) => offering.sources.map((source): Evidence => ({
      group: "courses", record: offering.name, recordHref: `/courses/${offering.id}#sources`,
      sourceTitle: source.title, publisher: offering.institutionName, url: source.url,
      scope: `${courseUses[source.kind]} · ${source.section}`, year: source.year, checkedOn: source.checkedOn,
      status: source.accessMethod === "unavailable" ? "Source unavailable"
        : source.accessMethod === "indexed" ? "Reviewed via official index" : "Source checked",
    }))));
  } else {
    unavailable.push("courses");
  }
  if (funding.status === "fulfilled") {
    rows.push(...funding.value.flatMap((award) => award.sources.map((source): Evidence => ({
      group: "funding", record: award.name, recordHref: `/bursaries/${award.id}#funding-sources`,
      sourceTitle: source.title, publisher: award.provider, url: source.url,
      scope: source.limitations || "Provider evidence for this funding route",
      year: source.policyYear, checkedOn: source.checkedOn,
      status: award.reviewDue ? "Review due" : "Source checked",
    }))));
  } else {
    unavailable.push("funding");
  }

  return { rows, unavailable };
}
