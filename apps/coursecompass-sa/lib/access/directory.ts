import type { LearnerFeatureId as ID } from "../learner-features";
import { learnerFeatures } from "../learner-features";

export const routes: Partial<Record<ID,string>> = {
  shortlist_change_monitor:"/alerts?view=shortlist",
  personalised_reminders:"/alerts?view=reminders",
  saved_search_updates:"/alerts?view=searches",
  change_digest:"/alerts?view=digest",
  personal_deadline_calendar:"/calendar",
  provider_document_checklists:"/calendar?view=checklists",
  application_timeline:"/calendar?view=timeline",
  calendar_export:"/calendar?view=export",
  funding_comparison:"/funding/plan/funding",
  total_cost_comparison:"/funding/plan/costs",
  residence_comparison:"/funding/plan/residence",
  course_comparison:"/compare/courses", intake_comparison:"/compare/intakes",
  subject_scenarios:"/scenarios/marks", pathway_alternatives:"/scenarios/routes", planning_scenarios:"/scenarios/plans",
  resource_library:"/resources", study_pack:"/resources/study-pack",
  course_catalogue:"/courses", institution_directory:"/institutions", career_explorer:"/careers",
  career_interest_match:"/career-matcher", learner_guides:"/guides", aps_calculator:"/aps-calculator",
  individual_course_fit:"/courses", indicative_course_matches:"/aps-calculator", academic_profile:"/aps-calculator",
  funding_directory:"/bursaries", individual_funding_fit:"/bursaries", published_fee_estimates:"/courses",
  funding_gap_estimate:"/funding/plan", official_deadlines:"/application-deadlines", official_apply:"/courses",
  saved_choices:"/dashboard?view=saved", private_application_profile:"/application-profile",
  guided_application:"/applications", manual_application_tracker:"/dashboard?view=applications",
  funding_watch:"/bursaries", practice_application:"/applications/simulation?kind=course",
  shared_study_plan:"/sharing/create", account_data_controls:"/account/plan#privacy", source_corrections:"/corrections",
  reusable_preparation_packs:"/applications/assistant", editable_pdf_drafts:"/applications/assistant?view=pdf",
  application_readiness_check:"/applications/assistant?view=readiness", comparison_pack:"/compare/report",
  paired_application_companion:"/applications/assistant?view=pair",
  mobile_application_companion:"/applications/assistant?view=mobile",
};
export const destination = (id: ID) => routes[id] ?? "/pricing#feature-"+id;
export const releaseText = {available:"Available", planned:"Planned", preview:"Limited preview", unavailable:"Temporarily unavailable"};
export const notes: Partial<Record<ID,string>> = {
  subject_scenarios:"Fictional example · Mathematics changes from 59% to 60%. A recorded 60% subject floor is crossed; other subject floors and the full score still matter.",
  pathway_alternatives:"Suggestions use the published catalogue. An unknown fee is not a lower price. Confirm eligibility and any transfer or articulation with the provider.",
  shared_study_plan:"Choose a 1-hour, 24-hour or 7-day expiry. A current adult profile and separate permission are needed. You can revoke access from My plan.",
  planning_scenarios:"Saved plans belong to your account. A lower-cost label is your planning choice, not a verified cost comparison. Your Free shortlist stays separate.",
  course_comparison:"Fictional example · Lerato has 69% for Maths. One course requires 70%, another 60%. Check each subject and APS separately.",
  intake_comparison:"Fictional example · At River College, the 2027 course is full-time at North Campus. The 2028 option is online. Actual coverage varies by intake.",
  manual_application_tracker:"Complete a profile for dashboard tracking. Manual tasks only require sign-in.",
  saved_choices:"The dashboard needs a completed profile. Guest bookmarks stay on this device.",
  resource_library:"Public reading. Some publisher directories require institution access. Only you can access your bookmarks.",
  study_pack:"Published sets only. Check for missing materials before you start. Sign in to resume saved progress.",
  individual_course_fit:"Use the fit checker on supported degrees. Trades show provider requirements.",
  academic_profile:"Save marks from your APS results or reopen a saved profile from the dashboard.",
  individual_funding_fit:"Open a listing to check recorded conditions.",
  published_fee_estimates:"Only where a source or labelled estimate exists.",
  official_apply:"Choose a course or funder. Submission takes place with the provider.",
  official_deadlines:"Public dates are free. Track applications manually or opt in to eligible funding watches. Plan deadlines with Pro when eligible.",
  funding_watch:"Free after sign-in. Watches depend on reviewed funding windows and recorded changes.",
  guided_application:"Requires a completed private profile and a supported target.",
  application_readiness_check:"Only your current profile, active packs and saved guided checklists. Provider requirements may be incomplete.",
  comparison_pack:"Choose two to four published programmes. Annual inputs stay in this tab. Confirm each fee with the provider.",
  reusable_preparation_packs:"Start from a supported guide with a completed profile. No automatic submission.",
  editable_pdf_drafts:"Select a snapshot and a compatible editable PDF. Files stay on this device.",
  paired_application_companion:"A pairing lasts 10 minutes. A one-use approval lasts up to 5 minutes. Extension installation is unverified.",
  mobile_application_companion:"Requires browser companion access. Web rehearsal only. Phone browsers and native integrations are unverified.",
  portal_assisted_fill:"Real portals remain guided only.",
};
export function protection(id: ID) {
  if (learnerFeatures[id].status === "planned") return "Release blocked · no released operation";
  if (id === "shared_study_plan") return "Owner consent · fixed copy · one signed-in reader · expiry and revocation";
  if (id === "comparison_pack") return "Course and funding access · local redacted export";
  if (id === "application_readiness_check") return "Owner-only checks · no submission";
  if (id === "editable_pdf_drafts") return "Server access check · local file processing";
  if (id === "mobile_application_companion") return "Fictional in-tab review · two approvals · no provider";
  if (id === "paired_application_companion") return "Pair, approve and redeem · synthetic only";
  if (id === "reusable_preparation_packs") return "Owner and preview checked on creation";
  if (id === "resource_library" || id === "study_pack") return "Public reading · private account saves · preview is read-only";
  return routes[id];
}
