import { learnerFeatures, type LearnerFeatureId as ID } from "@/lib/learner-features";
import { tiers } from "@/lib/access/policy";
import type { ToolAction } from "@/lib/access/tool-actions";

export const goals = {
  study: "Courses & careers", marks: "Marks & APS", funding: "Funding & costs",
  resources: "Study", apply: "Applications", organise: "My planning",
};
export const availability = {
  available: "Available", preview: "Limited preview", planned: "Planned", unavailable: "Temporarily unavailable",
};

type Group = { goal: keyof typeof goals; ids: ID[] };
// Presentation only. A group’s first matching entry becomes its visible action.
export const groups: Group[] = [
  { goal: "marks", ids: ["indicative_course_matches"] },
  { goal: "study", ids: ["career_interest_match", "career_explorer"] },
  { goal: "study", ids: ["institution_directory"] },
  { goal: "marks", ids: ["aps_calculator", "academic_profile"] },
  { goal: "study", ids: ["course_catalogue", "individual_course_fit", "official_apply"] },
  { goal: "marks", ids: ["subject_scenarios"] },
  { goal: "study", ids: ["pathway_alternatives"] },
  { goal: "organise", ids: ["planning_scenarios"] },
  { goal: "study", ids: ["course_comparison"] },
  { goal: "study", ids: ["intake_comparison"] },
  { goal: "funding", ids: ["funding_directory", "individual_funding_fit"] },
  { goal: "resources", ids: ["resource_library", "learner_guides"] },
  { goal: "resources", ids: ["study_pack"] },
  { goal: "funding", ids: ["funding_gap_estimate", "published_fee_estimates"] },
  { goal: "funding", ids: ["total_cost_comparison", "funding_comparison", "residence_comparison"] },
  { goal: "apply", ids: ["official_deadlines"] },
  { goal: "apply", ids: ["manual_application_tracker", "private_application_profile", "guided_application"] },
  { goal: "apply", ids: ["personal_deadline_calendar", "provider_document_checklists", "application_timeline", "calendar_export"] },
  { goal: "organise", ids: ["funding_watch", "saved_search_updates", "shortlist_change_monitor", "personalised_reminders", "change_digest"] },
  { goal: "organise", ids: ["saved_choices"] },
  { goal: "organise", ids: ["shared_study_plan"] },
  { goal: "apply", ids: ["practice_application", "application_readiness_check", "reusable_preparation_packs", "editable_pdf_drafts", "comparison_pack"] },
  { goal: "apply", ids: ["paired_application_companion", "mobile_application_companion", "portal_assisted_fill"] },
  { goal: "organise", ids: ["account_data_controls", "source_corrections"] },
];
export const guides: Partial<Record<ID, string>> = {
  paired_application_companion:"/product/application-tracker", mobile_application_companion:"/product/application-tracker",
  shared_study_plan:"/product/course-matching",
  application_readiness_check:"/product/application-tracker", reusable_preparation_packs:"/product/application-tracker",
  editable_pdf_drafts:"/product/application-tracker", comparison_pack:"/product/affordability",
  shortlist_change_monitor:"/product/application-tracker",
  personalised_reminders:"/product/application-tracker",
  saved_search_updates:"/product/application-tracker",
  change_digest:"/product/application-tracker",
  personal_deadline_calendar: "/product/application-tracker",
  provider_document_checklists: "/product/application-tracker",
  application_timeline: "/product/application-tracker",
  calendar_export: "/product/application-tracker",
  total_cost_comparison: "/product/affordability", funding_comparison: "/product/affordability", residence_comparison: "/product/affordability", funding_gap_estimate: "/product/affordability",
  subject_scenarios:"/product/aps-calculator", pathway_alternatives:"/product/course-matching", planning_scenarios:"/product/course-matching",
  course_comparison: "/product/course-matching", intake_comparison: "/product/course-matching",
  aps_calculator: "/product/aps-calculator", indicative_course_matches: "/product/course-matching",
  career_interest_match: "/product/career-guidance", manual_application_tracker: "/product/application-tracker",
};
const terms: Partial<Record<ID, string>> = {
  paired_application_companion:"assistance device browser extension pairing test helper Firefox Chrome Edge",
  mobile_application_companion:"assistance device mobile phone Android Safari iOS tablet review selections",
  portal_assisted_fill:"assistance device autofill provider guided portal",
  application_readiness_check:"review applications preparation", comparison_pack:"report export applications",
  editable_pdf_drafts:"pdf draft applications", reusable_preparation_packs:"applications companion preparation",
  funding_watch:"notifications alerts changes", shortlist_change_monitor:"notifications alerts changes", personalised_reminders:"notifications alerts changes", saved_search_updates:"notifications alerts changes", change_digest:"notifications alerts changes",
  personal_deadline_calendar:"calendar agenda planning deadlines", provider_document_checklists:"calendar planning documents missing",
  application_timeline:"calendar planning priority followup overdue", calendar_export:"calendar planning ics download",
  total_cost_comparison:"affordability annual tuition budget", funding_comparison:"affordability bursary awards loan", residence_comparison:"affordability accommodation rent",
  subject_scenarios:"what if maths mathematics mark improvement hypothetical baseline reset subject scenario scenarios",
  pathway_alternatives:"alternative routes backup pathway entry extended programme TVET trade artisan field location mode cost",
  planning_scenarios:"save backup plan preferred lower cost duplicate rename private scenario scenarios",
  course_comparison:"course comparison aps fit shortlist marks subjects", intake_comparison:"course comparison campus intake location delivery mode",
  aps_calculator: "aps calculator admission points score nsc results matric grade 12 marks",
  indicative_course_matches: "matric aps subject requirements eligibility programme fit",
  course_catalogue: "programmes degrees university search engineering find a study route nursing teaching business health education trade artisan apprenticeship TVET Northern Cape Okiep",
  institution_directory: "universities college campus",
  resource_library: "find a prospectus find past papers and memos matric nsc grade 12 exams exam papers past paper memo memoranda marking guidelines textbooks resources prospectus workbooks Setswana",
  study_pack: "practice revision checklist print answer book map Geography Accounting Grade 12",
  funding_directory: "bursary financial aid scholarship nsfas bursaries",
  individual_funding_fit: "bursary eligibility", funding_gap_estimate: "fees accommodation budget",
  official_deadlines: "deadline closing dates opening residence housing bursaries tvet", manual_application_tracker: "tracker progress",
  career_interest_match: "quiz career matcher", saved_choices: "saved plans favourites bookmarks",
  shared_study_plan:"sharing parent adviser read only review revoke recipient",
  account_data_controls: "privacy delete export sharing revoke", practice_application: "fictional form simulation applications assistance",
};
const normalise = (value: string) => value.toLowerCase().trim().replace(/\s+/g, " ");
const searchable = (id: ID) => normalise([id.replaceAll("_", " "), learnerFeatures[id].title,
  learnerFeatures[id].description, terms[id] ?? ""].join(" "));

// URLs may carry recognised catalogue terms only. All other queries stay in component memory.
const publicSearches = new Set(["find past papers and memos", "study pack", "find a prospectus", "past papers", "past paper", "grade 12", "financial aid",
  "admission points", "admission point score", "admission points score", "aps calculator", "matric results",
  "matric papers", "application dates", "closing dates", "study guides", "course matching", "career matcher",
  "bursary search", "matric exam papers", "course comparison", "funding gap", "exam papers",
  "study route", "find a study route", "what if", "backup plan", "mark scenarios", "northern cape", "saved plans", "past exam papers", "course fit", "application tracker", "past papers and memos",
  ...groups.flatMap(g => g.ids.flatMap(id => [normalise(learnerFeatures[id].title),
    ...normalise(learnerFeatures[id].title + " " + (terms[id] ?? "")).split(/[^a-z]+/).filter(w => w.length > 2)]))]);
export type Filters = { q: string; goal: string; plan: string; status: string };
export const clear: Filters = { q: "", goal: "", plan: "", status: "" };
export function readFilters(params: URLSearchParams): Filters {
  const q = normalise(params.get("q") || "");
  const goal = params.get("goal") || "", plan = params.get("plan") || "", status = params.get("status") || "";
  return {
    q: publicSearches.has(q) ? q : "",
    goal: Object.hasOwn(goals, goal) ? goal : "",
    plan: tiers.some(t => t === plan) ? plan : "",
    status: Object.hasOwn(availability, status) ? status : "",
  };
}
export function finderUrl(input: Filters) {
  const params = new URLSearchParams();
  const safe = readFilters(new URLSearchParams(input));
  for (const [key, value] of Object.entries(safe)) if (value) params.set(key, value);
  return "/product" + (params.size ? "?" + params : "");
}
export function visibleGroups(filters: Filters, actions: Record<ID, ToolAction>) {
  const words = normalise(filters.q).split(" ");
  return groups.filter(g => !filters.goal || filters.goal === g.goal || (["organise","funding","study"].includes(filters.goal)&&g.ids.includes("comparison_pack")) || (filters.goal==="funding" && g.ids.includes("funding_watch"))).map(group => ({
    ...group, ids: group.ids.filter(id => {
      if(filters.goal && filters.goal!==group.goal && group.ids.includes("comparison_pack") && id!=="comparison_pack")return false;
      const row = actions[id];
      if (row.unassigned && row.action!=="open") return false;
      return (!filters.plan || row.minimumPlan === filters.plan)
        && (!filters.status || (row.action === "retry" ? "unavailable" : row.status) === filters.status)
        && words.every(word => searchable(id).includes(word));
    }),
  })).filter(g => g.ids.length);
}
