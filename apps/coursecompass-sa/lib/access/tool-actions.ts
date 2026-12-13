import type { LearnerFeatureId as ID } from "../learner-features";
import { destination } from "./directory";
import { getFeatureAccess, privateFeatures, type Access } from "./policy";

export const freeAlternative = (id: ID): ID => {
  switch (id) {
    case "course_comparison": case "intake_comparison": return "individual_course_fit";
    case "subject_scenarios": return "aps_calculator";
    case "pathway_alternatives": return "course_catalogue";
    case "shared_study_plan": case "planning_scenarios": return "saved_choices";
    case "saved_search_updates": return "funding_directory";
    case "comparison_pack": case "funding_comparison": case "residence_comparison": case "total_cost_comparison": return "funding_gap_estimate";
    case "provider_document_checklists": case "application_timeline":
    case "shortlist_change_monitor": case "change_digest": case "personalised_reminders": case "personal_deadline_calendar": case "calendar_export": return "official_deadlines";
    default: return "practice_application";
  }
};

// Only registry-owned destinations can become a sign-in return path.
export function toolAction(access: Access, id: ID) {
  const decision = getFeatureAccess(access, id);
  const {reason, minimumPlan, status} = decision;
  const privateTool = privateFeatures.has(id);
  const unavailable = reason === "SERVICE_UNAVAILABLE" || reason === "FEATURE_UNAVAILABLE"
    || (access.degraded && !access.signedIn && (privateTool || minimumPlan !== "free") && status !== "planned");
  const href = destination(id);
  const signIn = reason === "AUTH_REQUIRED";
  const action = unavailable ? "retry" : status === "planned" ? "planned" : decision.allowed ? "open"
    : signIn && minimumPlan === "free" ? "signin" : "locked";
  return {
    id, minimumPlan, status, action, privateTool, reason,
    unassigned:!!access.policy?.rules[id].unassigned, benefit:access.benefits.includes(id),
    href: action === "open" ? href : signIn && !unavailable
      ? "/signin-with-chatgpt?return_to=" + encodeURIComponent(href) : null,
  } as const;
}
export type ToolAction = ReturnType<typeof toolAction>;
