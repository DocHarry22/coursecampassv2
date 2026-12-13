import { learnerFeatures, type LearnerFeatureId as ID } from "../learner-features";
import { learnerPlans, type LearnerPlanId as Plan } from "../pricing";

export const ids = Object.keys(learnerFeatures) as ID[];
export const tiers = learnerPlans.map(p => p.id);
export const modes = ["guest", ...tiers, "inspection"] as const;
export type Mode = typeof modes[number];
export type Release = "available" | "planned" | "preview" | "unavailable";
export type Rule = { minimumPlan: Plan; status: Release; dependsOn?: readonly ID[]; unassigned?: true };
export const dependencies: Partial<Record<ID,ID[]>> = {
  study_pack:["resource_library"],
  comparison_pack:["course_comparison","funding_comparison"],
  calendar_export:["personal_deadline_calendar"],
  change_digest:["shortlist_change_monitor"],
  reusable_preparation_packs:["private_application_profile"],
  editable_pdf_drafts:["practice_application"],
  paired_application_companion:["practice_application"],
  mobile_application_companion:["paired_application_companion"],
  portal_assisted_fill:["paired_application_companion"],
};
export const protectedFeature=(id:ID)=>learnerFeatures[id].minimumPlan==="free";
export const ruleMap=(make:(id:ID)=>Rule)=>Object.fromEntries(ids.map(id=>[id,make(id)])) as Record<ID,Rule>;
export type Registry = { version: string; rules: Record<ID, Rule> };
export const registry: Registry = { version: "v44.0", rules: ruleMap(id=>({minimumPlan:learnerFeatures[id].minimumPlan,status:learnerFeatures[id].status,dependsOn:dependencies[id]??[]})) };
export const isFeature = (s: string): s is ID => Object.hasOwn(learnerFeatures, s);
export const planInfo = (id: Plan) => learnerPlans.find(p => p.id === id)!;
export const includesPlan = (plan: Plan, min: Plan) => tiers.indexOf(plan) >= tiers.indexOf(min);
export const privateFeatures = new Set<ID>([
  "mobile_application_companion","shared_study_plan","application_readiness_check","comparison_pack",
  "shortlist_change_monitor","personalised_reminders","saved_search_updates","change_digest",
  "personal_deadline_calendar","provider_document_checklists","application_timeline","calendar_export",
  "course_comparison", "intake_comparison", "funding_comparison", "total_cost_comparison", "residence_comparison",
  "subject_scenarios", "pathway_alternatives", "planning_scenarios",
  "paired_application_companion", "reusable_preparation_packs", "editable_pdf_drafts",
  "academic_profile", "private_application_profile", "saved_choices", "guided_application",
  "manual_application_tracker", "funding_watch", "account_data_controls", "source_corrections",
]);
export type Access = {
  policy?: Registry; simulation?:boolean; signedIn: boolean; plan: Plan; benefits: ID[]; degraded?: boolean; inspection?: boolean;
};
export function asMode(mode: Mode): Access {
  return { signedIn: mode !== "guest", plan: mode === "inspection" ? "ultra" : mode === "guest" ? "free" : mode,
    benefits: [], inspection: mode === "inspection" };
}
type Constraints = { owned?: boolean; consent?: boolean; supported?: boolean; permitted?: boolean };
export function getFeatureAccess(user: Access, id: ID, checks: Constraints = {}, config = user.policy ?? registry, seen: ID[] = []) {
  const rule = config.rules[id];
  const { minimumPlan, status } = rule;
  const included = (!rule.unassigned && includesPlan(user.plan, minimumPlan)) || user.benefits.includes(id);
  const result = (reason: string) => ({ id, minimumPlan, status, included, allowed: reason === "ALLOWED", reason });
  if (status === "planned") return result("PLANNED");
  if (status === "unavailable" || seen.includes(id)) return result("FEATURE_UNAVAILABLE");
  if (!user.signedIn && (privateFeatures.has(id) || minimumPlan !== "free")) return result("AUTH_REQUIRED");
  if (Object.values(checks).includes(false)) return result("PERMISSION_DENIED");
  if (user.degraded && !protectedFeature(id)) return result("SERVICE_UNAVAILABLE");
  if (rule.unassigned && !included) return result("NOT_OFFERED");
  if (!included) return result(status === "preview" ? "PREVIEW_REQUIRED" : "SUBSCRIPTION_REQUIRED");
  if (rule.dependsOn?.some(dep => !getFeatureAccess(user, dep, checks, config, [...seen,id]).allowed))
    return result("DEPENDENCY_REQUIRED");
  return result("ALLOWED");
}
export const getAvailableFeatures = (a: Access) => ids.filter(id => getFeatureAccess(a,id).allowed);
export const getUpgradeOptions = (a: Access) => learnerPlans.filter(p => !includesPlan(a.plan,p.id));
