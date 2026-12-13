import { offeringKeys, offeringSchema } from "./catalogue/model";
import { fundingSchema } from "./funding/model";
import type { AdminPermission } from "@/lib/admin-permissions";

export const adminResourceNames = [
  "institutions", "campuses", "faculties", "courses", "qualifications", "careers", "resources",
  "bursaries", "scholarships", "internships", "learnerships", "graduate-programmes", "jobs", "deadlines",
  "community-groups",
] as const;

export type AdminResourceName = (typeof adminResourceNames)[number];

export interface AdminResourceConfig {
  recordType: string;
  singular: string;
  label: string;
  readPermission: AdminPermission;
  writePermission: AdminPermission;
  requiredFields: readonly string[];
  fields: readonly string[];
}

const sharedContentFields = [
  "description", "officialSourceUrl", "academicYear", "verificationStatus", "lastVerifiedAt", "archivedStatus",
] as const;

export const adminResourceConfig: Record<AdminResourceName, AdminResourceConfig> = {
  institutions: {
    recordType: "institution", singular: "institution", label: "Institutions", readPermission: "content.read", writePermission: "content.write",
    requiredFields: ["name", "institutionType", "province", "officialSourceUrl", "academicYear"],
    fields: ["name", "shortName", "institutionType", "sector", "registrationStatus", "accreditation", "province", "municipality", "address", "campuses", "contactInformation", "website", "applicationPortal", "logo", "description", "faculties", "courses", "applicationFee", "openingDate", "closingDate", "nsfasEligible", "residenceAvailable", "verificationStatus", "officialSourceUrl", "lastVerifiedAt", "academicYear", "archivedStatus"],
  },
  campuses: { recordType: "campus", singular: "campus", label: "Campuses", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "institutionId"], fields: ["name", "institutionId", "province", "municipality", "address", "contactInformation", ...sharedContentFields] },
  faculties: { recordType: "faculty", singular: "faculty", label: "Faculties", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "institutionId"], fields: ["name", "institutionId", "campusId", "description", "website", ...sharedContentFields] },
  courses: {
    recordType: "programme", singular: "course", label: "Courses", readPermission: "content.read", writePermission: "content.write",
    requiredFields: ["name", "institutionId", "qualificationType", "academicYear", "officialCourseUrl"],
    fields: ["description", "catalogueVersion", "confidence", "id", "programmeId", "institutionName", "campus", "city", "province", "durationYears", "intakeYear", "studyField", "reviewedOn", "officialProgrammeCode", "historicalIdentifiers", "requirements", "fees", "application", "sources", "seedRelease", "institutionId", "campusId", "facultyId", "department", "name", "qualificationType", "qualificationCode", "nqfLevel", "credits", "duration", "studyMode", "attendanceMode", "intakeYear", "tuitionFee", "estimatedTotalCost", "applicationFee", "apsRequirement", "subjectRequirements", "minimumPercentages", "additionalRequirements", "careerOutcomes", "accreditation", "openingDate", "closingDate", "officialCourseUrl", "feesSourceUrl", "admissionsSourceUrl", "prospectusSourceUrl", "academicYear", "verificationStatus", "lastVerifiedAt", "publishedStatus", "archivedStatus"],
  },
  qualifications: { recordType: "qualification", singular: "qualification", label: "Qualifications", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "qualificationType", "nqfLevel"], fields: ["name", "qualificationType", "qualificationCode", "nqfLevel", "credits", "duration", ...sharedContentFields] },
  careers: { recordType: "career", singular: "career", label: "Careers", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name"], fields: ["name", "industry", "description", "qualifications", "skills", "salaryRange", ...sharedContentFields] },
  resources: { recordType: "resource", singular: "resource", label: "Resources", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "officialSourceUrl"], fields: ["name", "resourceType", "description", "officialSourceUrl", "audience", "publishedStatus", "academicYear"] },
  bursaries: { recordType: "bursary", singular: "bursary", label: "Bursaries", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "provider", "officialSourceUrl"], fields: ["name", "provider", "value", "eligibility", "studyFields", "province", "openingDate", "closingDate", ...sharedContentFields] },
  scholarships: { recordType: "scholarship", singular: "scholarship", label: "Scholarships", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "provider", "officialSourceUrl"], fields: ["name", "provider", "value", "eligibility", "studyFields", "openingDate", "closingDate", ...sharedContentFields] },
  internships: { recordType: "internship", singular: "internship", label: "Internships", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "provider"], fields: ["name", "provider", "duration", "location", "stipend", "eligibility", "openingDate", "closingDate", ...sharedContentFields] },
  learnerships: { recordType: "learnership", singular: "learnership", label: "Learnerships", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "provider"], fields: ["name", "provider", "duration", "location", "stipend", "nqfLevel", "eligibility", "openingDate", "closingDate", ...sharedContentFields] },
  "graduate-programmes": { recordType: "graduate_programme", singular: "graduate programme", label: "Graduate programmes", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "provider"], fields: ["name", "provider", "duration", "location", "eligibility", "openingDate", "closingDate", ...sharedContentFields] },
  jobs: { recordType: "job", singular: "job", label: "Jobs", readPermission: "content.read", writePermission: "content.write", requiredFields: ["name", "provider"], fields: ["name", "provider", "location", "employmentType", "salaryRange", "eligibility", "openingDate", "closingDate", ...sharedContentFields] },
  deadlines: { recordType: "deadline", singular: "deadline", label: "Deadlines", readPermission: "applications.read", writePermission: "applications.write", requiredFields: ["name", "provider", "closingDate", "officialSourceUrl"], fields: ["name", "provider", "category", "closingDate", "verificationStatus", "officialSourceUrl", "notificationStatus", "academicYear", "description"] },
  "community-groups": { recordType: "community_group", singular: "community group", label: "Community groups", readPermission: "community.read", writePermission: "community.moderate", requiredFields: ["name"], fields: ["name", "description", "visibility", "moderators", "memberCount", "status"] },
};

export function isAdminResource(value: string): value is AdminResourceName {
  return adminResourceNames.includes(value as AdminResourceName);
}

export interface ValidationIssue { row?: number; field: string; message: string }

function isEmpty(value: unknown) {
  return value === undefined || value === null || (typeof value === "string" && !value.trim());
}

function validUrl(value: unknown) {
  if (isEmpty(value)) return true;
  try { return new URL(String(value)).protocol === "https:"; } catch { return false; }
}

function validDate(value: unknown) {
  return isEmpty(value) || !Number.isNaN(Date.parse(String(value)));
}

export function validateAdminRecord(resource: AdminResourceName, payload: Record<string, unknown>): ValidationIssue[] {
  const config = adminResourceConfig[resource];
  const issues: ValidationIssue[] = [];
  if ((resource === "bursaries" || resource === "scholarships") && payload.fundingVersion === 1) {
    const parsed = fundingSchema.safeParse(payload);
    if (!parsed.success) for (const issue of parsed.error.issues) issues.push({ field: issue.path.join("."), message: issue.message });
  }
  if (resource === "courses" && payload.catalogueVersion === 1) {
    const catalogue = offeringSchema.safeParse(payload);
    if (!catalogue.success) for (const issue of catalogue.error.issues) issues.push({ field: issue.path.join("."), message: issue.message });
  }
  for (const field of config.requiredFields) {
    if (isEmpty(payload[field])) issues.push({ field, message: `${field} is required.` });
  }
  for (const [field, value] of Object.entries(payload)) {
    if (/url$/i.test(field) && !validUrl(value)) issues.push({ field, message: `${field} must be a valid HTTPS URL.` });
    if (/(date|At)$/i.test(field) && !validDate(value)) issues.push({ field, message: `${field} must be a valid date.` });
  }
  const aps = Number(payload.apsRequirement);
  if (!isEmpty(payload.apsRequirement) && (!Number.isFinite(aps) || aps < 0 || aps > 60)) issues.push({ field: "apsRequirement", message: "APS must be between 0 and 60." });
  const nqf = Number(payload.nqfLevel);
  if (!isEmpty(payload.nqfLevel) && (!Number.isInteger(nqf) || nqf < 1 || nqf > 10)) issues.push({ field: "nqfLevel", message: "NQF level must be between 1 and 10." });
  for (const field of ["tuitionFee", "estimatedTotalCost", "applicationFee"]) {
    if (!isEmpty(payload[field]) && (!Number.isFinite(Number(payload[field])) || Number(payload[field]) < 0)) issues.push({ field, message: `${field} must be a positive number.` });
  }
  if (payload.verificationStatus === "verified" && isEmpty(payload.officialSourceUrl) && isEmpty(payload.officialCourseUrl)) issues.push({ field: "officialSourceUrl", message: "Verified data requires an official source URL." });
  return issues;
}

export function safeCsvValue(value: unknown): string {
  const raw = value == null ? "" : String(value);
  const protectedValue = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(protectedValue) ? `"${protectedValue.replaceAll('"', '""')}"` : protectedValue;
}

export function parseCsv(csv: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index];
    if (character === '"') {
      if (quoted && csv[index + 1] === '"') { cell += '"'; index += 1; }
      else quoted = !quoted;
    } else if (character === "," && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && csv[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = []; cell = "";
    } else cell += character;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  if (rows.length < 2) return [];
  const headers = rows[0].map((header) => header.trim());
  return rows.slice(1).map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
}

export function validateImportRows(resource: AdminResourceName, rows: Array<Record<string, unknown>>) {
  const seen = new Set<string>();
  return rows.map((row, index) => {
    const name = String(row.name ?? row.title ?? "").trim();
    const slug = String(row.slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
    const key = `${resource}:${slug}`;
    const issues = validateAdminRecord(resource, { ...row, name });
    if (resource==="courses" && row.catalogueVersion===1) {
      const candidate = offeringSchema.safeParse(row);
      if (candidate.success) {
        const keys = [`ID:${candidate.data.id}`,...offeringKeys(candidate.data)];
        if (keys.some(k=>seen.has(k))) issues.push({field:"programmeId", message:"Duplicate programme offering in this import."});
        keys.forEach(k=>seen.add(k));
      }
    }
    if (seen.has(key)) issues.push({ row: index + 2, field: "slug", message: "Duplicate row in this import." });
    seen.add(key);
    return { index, slug, name, payload: { ...row, name }, issues: issues.map((issue) => ({ ...issue, row: index + 2 })) };
  });
}

export function calculateCompleteness(records: Array<Record<string, unknown>>, requiredFields: readonly string[]) {
  if (!records.length || !requiredFields.length) return { percent: 0, completedFields: 0, totalFields: 0 };
  const totalFields = records.length * requiredFields.length;
  const completedFields = records.reduce((total, record) => total + requiredFields.filter((field) => !isEmpty(record[field])).length, 0);
  return { percent: Math.round((completedFields / totalFields) * 100), completedFields, totalFields };
}

export const approvalTransitions = {
  submit: "submitted", review: "under_review", "request-changes": "changes_requested",
  approve: "approved", publish: "published", archive: "archived", reject: "rejected",
} as const;

export function nextApprovalStatus(action: string) {
  return approvalTransitions[action as keyof typeof approvalTransitions] ?? null;
}

export const moderationTransitions = {
  assign: "assigned", dismiss: "dismissed", resolve: "resolved", escalate: "escalated",
  remove: "resolved", warn: "resolved", suspend: "resolved",
} as const;

export function nextModerationStatus(action: string) {
  return moderationTransitions[action as keyof typeof moderationTransitions] ?? null;
}

