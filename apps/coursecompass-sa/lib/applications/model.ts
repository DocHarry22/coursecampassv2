import { z } from "zod";

export const PROFILE_CONSENT_VERSION = "application-profile-2026-12-04";
const text = (max = 160) => z.string().trim().max(max).default("");
export const applicationProfileSchema = z.object({
  givenNames: text(), surname: text(), dateOfBirth: text(10), ageGroup: z.enum(["", "adult", "under18"]).default(""),
  citizenship: text(80), identityType: z.enum(["", "sa_id", "passport", "provide_at_source"]).default(""), identityNumber: text(40),
  contactEmail: z.union([z.email(), z.literal("")]).default(""), mobile: text(30),
  addressLine: text(240), city: text(100), province: text(100), postalCode: text(20), country: text(80),
  schoolName: text(200), emisNumber: text(30), qualificationSystem: text(80), schoolYear: text(4),
  currentStage: z.enum(["", "school", "completed_school", "tertiary", "working"]).default(""),
  previousStudy: z.enum(["", "none", "yes"]).default(""), previousStudyDetails: text(2000),
  guardianName: text(), guardianRelationship: text(80), guardianContact: text(160), guardianConsent: z.boolean().default(false),
  consentToStore: z.boolean().default(false),
}).strict();
export type ApplicationProfile = z.infer<typeof applicationProfileSchema>;
export const emptyApplicationProfile = (): ApplicationProfile => applicationProfileSchema.parse({});

export function ageOn(dateOfBirth: string, today = new Date().toISOString().slice(0, 10)): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || !Number.isFinite(Date.parse(dateOfBirth)) || new Date(dateOfBirth).toISOString().slice(0, 10) !== dateOfBirth || dateOfBirth > today) return null;
  const [y, m, d] = dateOfBirth.split("-").map(Number), [ty, tm, td] = today.split("-").map(Number);
  return ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
}

export function profileIssues(p: ApplicationProfile, today?: string): string[] {
  const issues: string[] = [];
  const required: [keyof ApplicationProfile, string][] = [["givenNames", "Legal given names"], ["surname", "Surname"], ["dateOfBirth", "Date of birth"], ["ageGroup", "Age group"], ["citizenship", "Citizenship"], ["identityType", "Identity document choice"], ["contactEmail", "Personal email"], ["mobile", "Mobile number"], ["addressLine", "Address"], ["city", "Town or city"], ["country", "Country"], ["currentStage", "Current study stage"], ["qualificationSystem", "School qualification"], ["schoolYear", "School completion year"], ["previousStudy", "Previous tertiary study"]];
  for (const [key, label] of required) if (!p[key]) issues.push(`${label} is required.`);
  const age = ageOn(p.dateOfBirth, today);
  if (p.dateOfBirth && (age === null || age < 10 || age > 110)) issues.push("Enter a valid date of birth.");
  if (age !== null && p.ageGroup && (age < 18) !== (p.ageGroup === "under18")) issues.push("The age group must match the date of birth.");
  if (p.mobile && !/^\+?[\d ()-]{7,30}$/.test(p.mobile)) issues.push("Enter a valid mobile number, including country code.");
  if (p.schoolYear && !/^(19|20)\d{2}$/.test(p.schoolYear)) issues.push("Enter the four-digit school completion year.");
  if (p.identityType === "sa_id" && p.identityNumber && !/^\d{13}$/.test(p.identityNumber)) issues.push("A South African ID number must contain 13 digits.");
  if (p.identityType === "provide_at_source" && p.identityNumber) issues.push("Clear the identity number when choosing to provide it only to the institution.");
  if (p.previousStudy === "yes" && !p.previousStudyDetails) issues.push("Summarise previous tertiary study and any existing student numbers.");
  if (p.currentStage === "school" && !p.schoolName) issues.push("School name is required for a current school learner.");
  if (p.ageGroup === "under18" || (age !== null && age < 18)) {
    if (!p.guardianName || !p.guardianRelationship || !p.guardianContact || !p.guardianConsent) issues.push("A parent or legal guardian must complete their details and confirm permission before this profile can be saved.");
  }
  if (!p.consentToStore) issues.push("Confirm permission to save this private profile.");
  return issues;
}

export const targetTypes = ["course", "programme", "institution", "funding"] as const;
export type TargetType = typeof targetTypes[number];
export const selectionSchema = z.object({ type: z.enum(targetTypes), id: z.string().min(1).max(180), windowId: z.string().max(180).default("") });
export type ApplicationSelection = z.infer<typeof selectionSchema>;
export const guidedStates = ["preparing", "portal_opened", "reported_submitted", "awaiting_response", "conditional_offer", "accepted", "unsuccessful"] as const;
export type GuidedState = typeof guidedStates[number];
export const stateLabel: Record<GuidedState, string> = { preparing: "Preparing", portal_opened: "Official page opened", reported_submitted: "Submitted — reported by you", awaiting_response: "Awaiting response — reported by you", conditional_offer: "Conditional offer — reported by you", accepted: "Accepted — reported by you", unsuccessful: "Unsuccessful — reported by you" };

export function applicationPath(s: ApplicationSelection): string {
  const q = new URLSearchParams({ type: s.type, id: s.id });
  if (s.windowId) q.set("windowId", s.windowId);
  return `/apply?${q}`;
}
export function safeReturnPath(value: string | undefined, fallback = "/dashboard"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\r\n]/.test(value)) return fallback;
  try { const u = new URL(value, "https://coursecompass.local"); return u.origin === "https://coursecompass.local" && !/^\/(?:signin-with-chatgpt|signout-with-chatgpt|callback|application-profile)(?:\/|$)/.test(u.pathname) ? `${u.pathname}${u.search}` : fallback; } catch { return fallback; }
}
export function officialHttps(value: string | undefined): string | null {
  try { const u = new URL(value ?? ""); return u.protocol === "https:" && !u.username && !u.password && !/^(localhost|127\.|0\.|\[|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(u.hostname) && !u.hostname.endsWith(".invalid") && u.hostname.includes(".") && !/[\r\n]/.test(value!) ? u.href : null; } catch { return null; }
}
export interface GuidedTarget {
  selection: ApplicationSelection; title: string; provider: string; institutionId: string | null; cycle: string;
  url: string | null; informationUrl: string | null; destinationKind: "portal" | "instructions" | "unavailable";
  status: string; checkedOn: string | null; warning: string; programmeCode: string | null;
  steps: string[]; documents: string[]; checklistComplete: boolean; applicationMode: string;
}
export interface GuidedRecord {
  id: string; type: TargetType; targetId: string; windowId: string; cycle: string; title: string; provider: string;
  state: GuidedState; checklist: string[]; reference: string; openedAt: string | null; reportedSubmittedAt: string | null; updatedAt: string;
}
