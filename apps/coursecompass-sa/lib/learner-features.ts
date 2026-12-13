import type { LearnerPlanId } from "./pricing";

export const learnerFeatureTopics = {
  discovery: "Courses, institutions and careers",
  study: "Study",
  academic: "APS, subjects and course fit",
  funding: "Funding, fees and residence",
  applications: "Applications and tracking",
  automation: "Monitoring and reminders",
  companion: "Assisted preparation and sharing",
  account: "Account and privacy",
} as const;

type LearnerFeature = {
  minimumPlan: LearnerPlanId;
  topic: keyof typeof learnerFeatureTopics;
  status: "available" | "preview" | "planned";
  title: string;
  description: string;
};

// These IDs identify capabilities independently of the wording on the pricing page.
export const learnerFeatures = {
  course_catalogue: {
    minimumPlan: "free", topic: "discovery", status: "available", title: "Find a course",
    description: "Search published intakes by field, campus, provider and qualification. Coverage varies by cycle.",
  },
  institution_directory: {
    minimumPlan: "free", topic: "discovery", status: "available", title: "Browse institutions",
    description: "Find institutions by province. Check published intakes separately from admission research.",
  },
  career_explorer: {
    minimumPlan: "free", topic: "discovery", status: "available", title: "Career and training explorer",
    description: "Explore career examples and follow subject guidance to published routes.",
  },
  career_interest_match: {
    minimumPlan: "free", topic: "discovery", status: "available", title: "Explore career interests",
    description: "Explore career ideas with marks and interests, or try the short subject guide without marks.",
  },
  learner_guides: {
    minimumPlan: "free", topic: "study", status: "available", title: "Study and application guides",
    description: "Read guides on choosing a course, meeting requirements and preparing applications.",
  },
  aps_calculator: {
    minimumPlan: "free", topic: "academic", status: "available", title: "Check my APS",
    description: "Use your matric marks to estimate your Admission Point Score and check how each subject counts.",
  },
  individual_course_fit: {
    minimumPlan: "free", topic: "academic", status: "available", title: "Individual course fit",
    description: "Check supported degrees against recorded APS and subject requirements. Trades show provider entry rules.",
  },
  indicative_course_matches: {
    minimumPlan: "free", topic: "academic", status: "available", title: "Match courses to my marks",
    description: "Explore suggested programmes using your subjects and marks, including alternatives where available.",
  },
  academic_profile: {
    minimumPlan: "free", topic: "academic", status: "available", title: "Saved academic profile",
    description: "Save and edit your subjects and marks after signing in, then reuse them in supported checks.",
  },
  funding_directory: {
    minimumPlan: "free", topic: "funding", status: "available", title: "Find funding",
    description: "Search bursaries, scholarships and loans. Check conditions with each funder.",
  },
  individual_funding_fit: {
    minimumPlan: "free", topic: "funding", status: "available", title: "Basic funding fit",
    description: "Check recorded funding conditions and see which parts still need confirmation from the provider.",
  },
  published_fee_estimates: {
    minimumPlan: "free", topic: "funding", status: "available", title: "Published fees and estimates",
    description: "See available tuition figures and labelled estimates, with the relevant intake and source where recorded.",
  },
  funding_gap_estimate: {
    minimumPlan: "free", topic: "funding", status: "available", title: "Estimate my funding gap",
    description: "Build one free annual budget. See what confirmed funding covers and which costs are still unknown.",
  },
  official_deadlines: {
    minimumPlan: "free", topic: "applications", status: "available", title: "Check application dates",
    description: "Filter published dates by provider and intake. Where no current date is verified, check the provider’s official notice.",
  },
  official_apply: {
    minimumPlan: "free", topic: "applications", status: "available", title: "Official application links",
    description: "Follow a published provider link and complete the application yourself. Check that your intake is still open.",
  },
  saved_choices: {
    minimumPlan: "free", topic: "applications", status: "available", title: "Open my shortlist",
    description: "Bookmark courses on this device. Sign in and complete your private profile to review account choices on the dashboard.",
  },
  private_application_profile: {
    minimumPlan: "free", topic: "applications", status: "available", title: "Private application profile",
    description: "Save editable preparation details under your own account and review them before applying.",
  },
  guided_application: {
    minimumPlan: "free", topic: "applications", status: "available", title: "Guided application preparation",
    description: "Use the preparation guide for supported course, institution and funding choices before opening the official portal.",
  },
  manual_application_tracker: {
    minimumPlan: "free", topic: "applications", status: "available", title: "Track my applications",
    description: "Track applications free. Add private tasks, edit your progress and keep funding records in the funding tracker.",
  },
  funding_watch: {
    minimumPlan: "free", topic: "automation", status: "available", title: "Opt-in funding watches",
    description: "Opt in to in-app updates on supported funding routes. Check the provider even if no notice arrives.",
  },
  practice_application: {
    minimumPlan: "free", topic: "companion", status: "available", title: "Practise an application",
    description: "Test only · Try a fictional course or funding form for free. No sign-in, download or pairing required.",
  },
  account_data_controls: {
    minimumPlan: "free", topic: "account", status: "available", title: "Manage my data",
    description: "Export your own data, revoke shared plans or delete your account. Receiving a plan is free after sign-in.",
  },
  source_corrections: {
    minimumPlan: "free", topic: "account", status: "available", title: "Report incorrect information",
    description: "Submit a source-backed correction for review when you find an outdated or inaccurate listing.",
  },
  course_comparison: {
    minimumPlan: "plus", topic: "academic", status: "available", title: "Compare my courses",
    description: "Check two to four published courses against your marks. See which subject requirements you meet and where you fall short.",
  },
  subject_scenarios: {
    minimumPlan: "plus", topic: "academic", status: "available", title: "What if my marks improve?",
    description: "Compare a working copy of your marks with a hypothetical change. Check APS and each subject requirement while keeping your saved results intact.",
  },
  pathway_alternatives: {
    minimumPlan: "plus", topic: "academic", status: "available", title: "Find another route",
    description: "Explore related published courses and trade routes by entry requirements, field, location, mode and recorded cost. See where evidence is missing.",
  },
  intake_comparison: {
    minimumPlan: "plus", topic: "discovery", status: "available", title: "Compare campuses and intakes",
    description: "Compare locations, study modes, entry requirements and fee estimates for two to four published intakes.",
  },
  funding_comparison: {
    minimumPlan: "plus", topic: "funding", status: "available", title: "Compare funding",
    description: "Compare two funding packages for the same budget. Keep confirmed awards, potential aid and loans separate.",
  },
  total_cost_comparison: {
    minimumPlan: "plus", topic: "funding", status: "available", title: "Compare study costs",
    description: "Compare two study options in rand for one academic year, including once-off fees and monthly costs.",
  },
  residence_comparison: {
    minimumPlan: "plus", topic: "funding", status: "available", title: "Compare residence support",
    description: "Compare rent, deposits, meals and uncovered housing costs for two residences you enter.",
  },
  planning_scenarios: {
    minimumPlan: "plus", topic: "applications", status: "available", title: "Save a backup plan",
    description: "Keep named preferred, backup and lower-cost plans privately. Restore, rename or duplicate a plan and review changed or removed courses.",
  },
  shortlist_change_monitor: {
    minimumPlan: "pro", topic: "automation", status: "preview", title: "Shortlist changes",
    description: "Follow reviewed changes to saved courses, tracked funding and saved dates. Automatic checks are planned.",
  },
  personalised_reminders: {
    minimumPlan: "pro", topic: "automation", status: "preview", title: "Deadline reminders",
    description: "Choose a verified closing date and an offset in South African time. Scheduled delivery is planned.",
  },
  saved_search_updates: {
    minimumPlan: "pro", topic: "automation", status: "preview", title: "Saved-search updates",
    description: "Save a search across courses, funding and residence notices. Automatic updates are planned.",
  },
  change_digest: {
    minimumPlan: "pro", topic: "automation", status: "preview", title: "In-app change digest",
    description: "Review recorded alerts by day, see why a change matters and open the source. No email or push delivery.",
  },
  personal_deadline_calendar: {
    minimumPlan: "pro", topic: "applications", status: "available", title: "Personal application calendar",
    description: "See course, funding and residence dates together with your tasks in a monthly calendar or agenda. Save dates to spot changes.",
  },
  provider_document_checklists: {
    minimumPlan: "pro", topic: "applications", status: "available", title: "Provider document checklists",
    description: "Check missing items for a supported intake. Open each source and save your progress.",
  },
  application_timeline: {
    minimumPlan: "pro", topic: "applications", status: "available", title: "Application timeline and follow-ups",
    description: "Review your tracker activity, set a next action and follow-up date, and prioritise overdue tasks.",
  },
  calendar_export: {
    minimumPlan: "pro", topic: "applications", status: "available", title: "Export verified dates",
    description: "Choose individual verified events for an ICS download. Private notes stay out of the file. No live sync.",
  },
  portal_assisted_fill: {
    minimumPlan: "ultra", topic: "companion", status: "planned", title: "Real portal assistance",
    description: "Planned. No provider is approved for field transfer. Use the guided route and enter your details yourself.",
  },
  reusable_preparation_packs: {
    minimumPlan: "ultra", topic: "companion", status: "preview", title: "Prepare a pack",
    description: "Save a private snapshot from a supported guide. Check the profile, result set and intake again before reuse. You submit yourself.",
  },
  editable_pdf_drafts: {
    minimumPlan: "ultra", topic: "companion", status: "preview", title: "Prepare a draft",
    description: "Fill selected blank text fields and dropdowns in a compatible PDF up to 5 MB on this device. Scans and locked forms need manual completion.",
  },
  paired_application_companion: {
    minimumPlan: "ultra", topic: "companion", status: "preview", title: "Pair a test browser",
    description: "Test only · Pair a helper for fictional practice. Select fields and approve each transfer. No provider receives your details.",
  },
  comparison_pack: {
    minimumPlan: "ultra", topic: "companion", status: "preview", title: "Download comparisons",
    description: "Preview a printable draft for two to four programmes. Choose which annual fee estimates, funding gaps and official references to include.",
  },
  shared_study_plan: {
    minimumPlan: "ultra", topic: "companion", status: "preview", title: "Review a plan together",
    description: "Choose courses from a saved plan and preview a read-only copy for one signed-in parent or adviser. Only eligible adults can share.",
  },
  application_readiness_check: {
    minimumPlan: "ultra", topic: "applications", status: "preview", title: "Check readiness",
    description: "Review your private profile and guided checklists. Confirm unknown requirements with each provider before you submit.",
  },
  mobile_application_companion: {
    minimumPlan: "ultra", topic: "companion", status: "preview", title: "Prepare on mobile",
    description: "Test only · Review fictional course or funding choices in this tab. Check each answer before copying it into a practice form.",
  },
  resource_library: {
    minimumPlan: "free", topic: "study", status: "available", title: "Browse the resource library",
    description: "Browse published papers, workbooks, prospectuses and funding guides. Sign in to save resources privately.",
  },
  study_pack: {
    minimumPlan: "free", topic: "study", status: "available", title: "Build a study pack",
    description: "Match a paper to its memo and available extras. Print the checklist or sign in to save your progress.",
  },
} as const satisfies Record<string, LearnerFeature>;

export type LearnerFeatureId = keyof typeof learnerFeatures;
