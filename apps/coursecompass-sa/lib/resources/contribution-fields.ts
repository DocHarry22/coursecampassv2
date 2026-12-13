import { z } from "zod";
import { resourceCollectionSchema, resourceIdSchema, resourceTypeSchema } from "./catalogue";

export const contributionKinds = {
  link: "Suggest a publisher link",
  correction: "Suggest a correction",
  request: "Request a missing resource",
  report: "Report a resource",
} as const;
export const contributionKindSchema = z.enum(["link", "correction", "request", "report"]);
export type ContributionKind = z.infer<typeof contributionKindSchema>;

export const contributionStates = {
  draft: "Draft",
  submitted: "Submitted",
  in_review: "Under review",
  changes_requested: "Changes requested",
  published: "Published",
  declined: "Declined",
  withdrawn: "Withdrawn",
  resolved: "Resolved",
} as const;
export type ContributionStatus = keyof typeof contributionStates;

export const reportReasons = {
  copyright: "Copyright or permission",
  privacy: "Personal information",
  incorrect: "Incorrect or broken",
  assessment: "Active or leaked assessment",
  duplicate: "Duplicate",
  fraud: "Misrepresentation",
  other: "Other",
} as const;

export const correctionFields = {
  title: "Title",
  summary: "Description",
  publisher: "Publisher name",
  year: "Edition year",
  session: "Exam session",
  subject: "Subject or module",
  institution: "Institution",
  level: "Grade or study level",
  language: "Language",
  sourceUrl: "Publisher link",
} as const;
export const correctionFieldSchema = z.enum(Object.keys(correctionFields) as (keyof typeof correctionFields)[]);
export const linkFormats = {
  "publisher-page": "Publisher page",
  "publisher-pdf": "Publisher-hosted PDF",
  institution: "Institution access guide",
} as const;
export const reportReasonSchema = z.enum(Object.keys(reportReasons) as (keyof typeof reportReasons)[]);

const bounded = (length: number) => z.string().trim().max(length).optional();
export const contributionFieldsSchema = z.strictObject({
  kind: contributionKindSchema,
  resourceId: resourceIdSchema.or(z.literal("")).optional(),
  collection: resourceCollectionSchema.or(z.literal("")).optional(),
  type: resourceTypeSchema.exclude(["Checklist", "Methodology"]).or(z.literal("")).optional(),
  format: z.enum(Object.keys(linkFormats) as (keyof typeof linkFormats)[]).or(z.literal("")).optional(),
  title: bounded(180),
  summary: bounded(520),
  publisher: bounded(160),
  institution: bounded(160),
  level: bounded(70),
  subject: bounded(100),
  year: bounded(4),
  session: bounded(80),
  language: bounded(100),
  sourceUrl: bounded(1000),
  field: correctionFieldSchema.or(z.literal("")).optional(),
  value: bounded(1000),
  reason: reportReasonSchema.or(z.literal("")).optional(),
  message: bounded(1200),
});
export type ContributionFields = z.infer<typeof contributionFieldsSchema>;

export const contributionIdSchema = z.uuid();
export const revisionSchema = z.int().positive();

export const editorActions = [
  "start", "request_changes", "publish", "decline", "resolve", "withdraw_link", "restore",
  "hide_resource", "restore_resource",
] as const;
export type EditorAction = (typeof editorActions)[number];

export const decisionSchema = z.strictObject({
  id: contributionIdSchema,
  revision: revisionSchema,
  action: z.enum(editorActions),
  feedback: bounded(1200),
  evidence: bounded(1200),
  sourceVerified: z.boolean().optional(),
  safetyVerified: z.boolean().optional(),
  pagesVerified: z.boolean().optional(),
  addsValue: z.boolean().optional(),
  reason: reportReasonSchema.optional(),
});

export type ContributionDecision = z.infer<typeof decisionSchema>;

export type Contribution = {
  document?: boolean;
  id: string;
  resourceId: string | null;
  fields: ContributionFields;
  status: ContributionStatus;
  revision: number;
  feedback: string;
  createdAt: string;
  submittedAt: string | null;
  updatedAt: string;
};

export type ContributionEvent = {
  action: string;
  status: ContributionStatus;
  createdAt: string;
  evidence?: string;
  feedback?: string;
  reason?: keyof typeof reportReasons;
  addsValue?: boolean;
  pagesVerified?: boolean;
};

export type PointsEntry = {
  id: string;
  contributionId: string;
  points: number;
  reason: string;
  createdAt: string;
};

export type ContributionAccountData = {
  contributions: Contribution[];
  balance: number;
  ledger: PointsEntry[];
  dailyCap: number;
};

export type ReviewContribution = Contribution & {
  imported: boolean;
  possibleDuplicates: number;
  lastAction: string;
  hasEdition: boolean;
  isOwn: boolean;
  events: ContributionEvent[];
};

export const contributionConsentVersion = "resource-pilot-v1";

export function isEditableContribution(status: ContributionStatus) {
  return status === "draft" || status === "changes_requested";
}

export function canWithdrawContribution(status: ContributionStatus) {
  return isEditableContribution(status) || ["submitted", "in_review", "published"].includes(status);
}
