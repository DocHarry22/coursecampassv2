import reviews from "../deadlines/funding-review.json" with {type:"json"};
import { z } from "zod";

export const fundingTypes = ["bursary", "scholarship", "sponsored_bursary", "service_linked_bursary", "student_loan", "fee_reduction", "financial_assistance", "registration_assistance", "residence_support"] as const;
export const fundingStatuses = ["upcoming", "open", "closing_soon", "closed", "date_unconfirmed", "product_available", "review_due"] as const;
export const applicationStatuses = ["shortlisted", "preparing", "submitted", "awaiting_response", "offered", "accepted", "declined", "unsuccessful", "paid", "renewal_due"] as const;
export const coverageKeys = ["tuition", "registration", "historical_debt", "books", "device", "accommodation", "deposit", "meals", "transport", "living", "temporary_accommodation", "disability_support"] as const;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v);
const url = z.string().url().refine(v => { const u = new URL(v); return u.protocol === "https:" && !u.username && !u.password; }, "Use an official HTTPS URL without credentials.");
export const windowSchema = z.object({
  id: z.string().min(1).max(180), applicantGroup: z.string().min(1).max(150),
  opensOn: date.nullable(), closesOn: date.nullable(), opensAt: z.string().datetime({ offset: true }).nullable(), closesAt: z.string().datetime({ offset: true }).nullable(),
  precision: z.enum(["date", "minute", "unconfirmed"]), observedOpenOn: date.nullable(), override: z.enum(["closed", "withdrawn"]).nullable(),
}).refine(w => !w.opensOn || !w.closesOn || w.opensOn <= w.closesOn, "Opening date must precede closing date.");
export const fundingSchema = z.object({
  fundingVersion: z.literal(1), id: z.string().regex(/^cc-funding-[a-z0-9-]+$/), name: z.string().min(3).max(200), provider: z.string().min(2).max(160),
  fundingType: z.enum(fundingTypes), origin: z.string().max(80), fundingYear: z.number().int().min(2020).max(2100).nullable(), targetYear: z.number().int(), policyYears: z.array(z.number().int()),
  institutionIds: z.array(z.string().max(80)), institutionApprovalRequired: z.boolean(), fieldIds: z.array(z.string().max(100)), approvedProgrammeIds: z.array(z.string()).nullable(),
  applicationMode: z.string().min(1).max(100), applicationUrl: url, summary: z.string().max(2000), windows: z.array(windowSchema).min(1).max(20),
  coverage: z.record(z.string(), z.enum(["conditional", "not_covered", "unconfirmed"])),
  limits: z.array(z.object({ kind: z.string(), amountCents: z.number().int().nonnegative(), note: z.string(), year: z.number().int().nullable() })),
  eligibilityNotes: z.array(z.string().max(2000)), unresolved: z.array(z.string().max(2000)), documents: z.array(z.string().max(500)), documentsComplete: z.boolean(), steps: z.array(z.string().max(1000)), cofunding: z.string(),
  repayment: z.object({ classification: z.string(), quoteRequired: z.boolean() }),
  checkedOn: date, reviewAfterDays: z.number().int().min(1).max(90), publicationLevel: z.enum(["limited", "review_required"]),
  rules: z.object({ minimumAverage: z.number().min(0).max(100).optional(), maximumIncome: z.number().nonnegative().optional(), incomeBoundaryUnconfirmed: z.boolean().optional(), maximumAge: z.number().int().optional(), citizenship: z.string().optional(), existingMqaOnly: z.boolean().optional(), teachingOnly: z.boolean().optional(), governmentFundingExcluded: z.boolean().optional() }),
  sources: z.array(z.object({ id: z.string(), title: z.string(), url, checkedOn: date, policyYear: z.number().int().nullable(), access: z.string(), limitations: z.string() })).min(1).max(15),
  seedRelease: z.string(), officialSourceUrl: url, academicYear: z.string(),
});
export type Funding = z.infer<typeof fundingSchema>;
export type FundingWindow = Funding["windows"][number];
export type FundingStatus = typeof fundingStatuses[number];
export const label = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, x => x.toUpperCase());
export function saDate(now = new Date()) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now); }
export function windowStatus(f: Funding, w: FundingWindow, now = new Date(), sourceChanged = false): FundingStatus {
  const today = saDate(now);
  if (w.override) return "closed";
  if ((w.closesAt && now.getTime() >= Date.parse(w.closesAt)) || (!w.closesAt && w.closesOn && today > w.closesOn)) return "closed";
  if (sourceChanged || Date.parse(today) - Date.parse(f.checkedOn) > f.reviewAfterDays * 86400000) return "review_due";
  if (f.publicationLevel !== "limited") return "date_unconfirmed";
  if (f.applicationMode === "credit_application") return "product_available";
  if (/automatic|invitation|assessment/.test(f.applicationMode) && !w.opensOn && !w.closesOn) return "date_unconfirmed";
  if ((w.opensAt && now.getTime() < Date.parse(w.opensAt)) || (!w.opensAt && w.opensOn && today < w.opensOn)) return "upcoming";
  // A closing date alone does not establish an open call. A dated official observation can.
  if (!w.opensOn && !w.opensAt && (!w.observedOpenOn || today < w.observedOpenOn)) return "date_unconfirmed";
  if (!w.closesOn && !w.closesAt) return "date_unconfirmed";
  return w.closesOn && Date.parse(w.closesOn) - Date.parse(today) <= 7 * 86400000 ? "closing_soon" : "open";
}
export function dateReviews(f: Funding,w:FundingWindow,now:Date) {
  const today=saDate(now);
  const matching=reviews.filter(x=>x.id===f.id && x.window===w.id && x.group===w.applicantGroup
    && x.intake===f.fundingYear && x.checked<=today);
  // A record-level edit (e.g. contact details) cannot reconcile two provider notices.
  // Keep both until an editor retires the obsolete evidence for this specific intake.
  const disputed=new Set(matching.map(x=>x.closingDate).filter(Boolean)).size>1 ||
    new Set(matching.map(x=>x.openingDate).filter(Boolean)).size>1;
  return disputed ? matching : matching.filter(x=>x.checked>=f.checkedOn);
}
export function fundingView(f: Funding, now = new Date(), sourceChanged = false) {
  return { ...f, windowStates: f.windows.map(w => {
    const dates=dateReviews(f,w,now);
    const conflict=[w,...dates.map(x=>({opensOn:x.openingDate,closesOn:x.closingDate}))];
    const disputed=["opensOn","closesOn"].some(key=>new Set(conflict.map(x=>x[key as "opensOn"|"closesOn"]).filter(Boolean)).size>1);
    const status:FundingStatus=disputed?"review_due":windowStatus(f,w,now,sourceChanged);
    return {...w,disputed,status};
  }), sourceChanged, reviewDue: sourceChanged || Date.parse(saDate(now)) - Date.parse(f.checkedOn) > f.reviewAfterDays * 86400000 };
}
export type FundingView = ReturnType<typeof fundingView>;
export function filterFunding(rows: FundingView[], params: URLSearchParams) {
  const q = (params.get("q") ?? "").trim().toLowerCase();
  return rows.filter(f => (!q || [f.name, f.provider, f.summary, ...f.fieldIds].join(" ").toLowerCase().includes(q))
    && (!params.get("type") || f.fundingType === params.get("type"))
    && (!params.get("origin") || f.origin === params.get("origin"))
    && (!params.get("institution") || f.institutionIds.includes(params.get("institution")!) || (params.get("includeUnknown") === "true" && !f.institutionIds.length))
    && (!params.get("coverage") || Object.entries(f.coverage).some(([k,v]) => k === params.get("coverage") && v === "conditional"))
    && (!params.get("status") || f.windowStates.some(w => w.status === params.get("status")))
    && (!params.get("group") || f.windows.some(w => w.applicantGroup === params.get("group")))
    && (!params.get("field") || f.fieldIds.includes(params.get("field")!)));
}
export const matchProfileSchema = z.object({ institutionId: z.string().max(80).optional(), programmeId: z.string().max(180).optional(), fieldId: z.string().max(100).optional(), applicantGroup: z.string().max(150).optional(), average: z.number().min(0).max(100).optional(), income: z.number().min(0).max(100000000).optional(), age: z.number().int().min(0).max(120).optional(), citizenship: z.string().max(80).optional(), existingMqa: z.boolean().optional(), governmentFunding: z.boolean().optional() });
export function assessFunding(f: Funding, raw: unknown) {
  const p = matchProfileSchema.parse(raw); const gaps: string[] = []; const missing: string[] = []; const met: string[] = [];
  if (p.institutionId && f.institutionIds.length && !f.institutionIds.includes(p.institutionId)) gaps.push("This institution is outside the recorded funding scope.");
  else if (f.institutionIds.length && !p.institutionId) missing.push("Choose your institution.");
  else if (!f.institutionIds.length) missing.push("Provider approval of the institution is not fully mapped.");
  if (p.fieldId && f.fieldIds.length && !f.fieldIds.includes(p.fieldId)) {
    if ((f.id === "cc-funding-funza" && p.fieldId !== "education") || (f.id === "cc-funding-dsac" && !["heritage","archaeology","museology","archives","conservation"].includes(p.fieldId))) gaps.push("This field is outside the recorded funding fields.");
    else missing.push("The provider's field and qualification mapping needs confirmation.");
  }
  if (f.approvedProgrammeIds === null) missing.push("The exact approved qualification list still needs confirmation.");
  else if (!p.programmeId) missing.push("Choose an exact qualification.");
  else if (!f.approvedProgrammeIds.includes(p.programmeId)) gaps.push("This qualification is not in the recorded approved list.");
  if (p.applicantGroup && !f.windows.some(w => w.applicantGroup === p.applicantGroup)) missing.push("Confirm the correct applicant route with the provider.");
  const r = f.rules;
  if (f.id === "cc-funding-wits-wraf") {
    const minimum = p.applicantGroup === "special_consideration_48_to_under_50_average" ? 48 : 50;
    if (p.average === undefined) missing.push("Prior-year academic average is needed.");
    else if (p.average < minimum || (p.applicantGroup === "special_consideration_48_to_under_50_average" && p.average >= 50)) gaps.push("The academic average does not fit the selected WRAF applicant route.");
  }
  for (const [key,threshold,isMin,title] of [["average",r.minimumAverage,true,"Academic average"],["income",r.maximumIncome,false,"Household income"],["age",r.maximumAge,false,"Age"]] as const) {
    if (threshold === undefined) continue; const value = p[key];
    if (value === undefined) missing.push(`${title} is needed.`);
    else if (key === "income" && r.incomeBoundaryUnconfirmed && value === threshold) missing.push("The exact income boundary conflicts between source documents; ask the provider.");
    else if (isMin ? value < threshold : value > threshold) gaps.push(`${title} falls outside the recorded requirement (${isMin ? "minimum" : "maximum"} ${threshold.toLocaleString("en-ZA")}).`);
    else met.push(`${title} meets the recorded threshold.`);
  }
  if (r.existingMqaOnly) { if (p.existingMqa === false) gaps.push("This is only for existing MQA bursars."); else if (p.existingMqa === undefined) missing.push("Confirm whether you are already an MQA bursar."); }
  if (r.citizenship) { if (!p.citizenship) missing.push("Citizenship is needed."); else if (p.citizenship !== r.citizenship) gaps.push("The recorded citizenship requirement is not met."); }
  if (r.governmentFundingExcluded && p.governmentFunding === true) gaps.push("Existing government funding conflicts with this route's recorded exclusions.");
  if (f.publicationLevel !== "limited" || f.unresolved.length) missing.push("Read the unresolved conditions and confirm them with the provider.");
  // Even a recorded academic match is not a credit, admission or award decision.
  return { status: gaps.length ? "known_gaps" : missing.length ? "information_missing" : "recorded_conditions_appear_met", gaps, missing, met, guaranteed: false, notice: "Selection, current provider rules, qualification approval and funding availability still apply. APS alone does not determine funding." };
}

export function calculateFundingGap(costs: Record<string, number>, allocations: { component: string; amountCents: number; state: string; sharedCapId?: string }[], caps: Record<string, number> = {}) {
  const remaining = { ...costs }; const used: Record<string, number> = {}; let confirmed = 0;
  for (const a of allocations) {
    if (a.state !== "confirmed" || !Number.isSafeInteger(a.amountCents) || a.amountCents < 0) continue;
    const capLeft = a.sharedCapId ? Math.max(0, (caps[a.sharedCapId] ?? 0) - (used[a.sharedCapId] ?? 0)) : a.amountCents;
    const componentKey = `${a.sharedCapId}:${a.component}`;
    const componentLeft = a.sharedCapId && caps[componentKey] !== undefined ? Math.max(0,caps[componentKey]-(used[componentKey]??0)) : a.amountCents;
    const take = Math.min(Math.max(0, remaining[a.component] ?? 0), a.amountCents, capLeft, componentLeft);
    remaining[a.component] = (remaining[a.component] ?? 0) - take; confirmed += take;
    if (a.sharedCapId) used[a.sharedCapId] = (used[a.sharedCapId] ?? 0) + take;
    used[componentKey] = (used[componentKey]??0)+take;
  }
  return { costCents: Object.values(costs).reduce((a,b)=>a+b,0), confirmedCents: confirmed, shortfallCents: Object.values(remaining).reduce((a,b)=>a+b,0), remaining };
}
