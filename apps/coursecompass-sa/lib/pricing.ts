import type { LearnerFeatureId } from "./learner-features";

export type LearnerPlanId = "free" | "plus" | "pro" | "ultra";

export const learnerPlans = [
  {
    id: "free",
    name: "Free",
    monthlyRand: 0,
    description: "Find your options and see what each provider requires.",
    highlights: [
      "course_catalogue",
      "aps_calculator",
      "funding_directory",
      "official_apply",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    monthlyRand: 29,
    description: "Compare course fit, explore mark changes and keep private backup plans.",
    highlights: [
      "course_comparison",
      "intake_comparison",
      "subject_scenarios",
      "planning_scenarios",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    monthlyRand: 49,
    description: "Plan deadlines and preview in-app alert settings. Automatic Pro delivery is planned.",
    highlights: [
      "provider_document_checklists",
      "application_timeline",
      "personal_deadline_calendar",
    ],
  },
  {
    id: "ultra",
    name: "Ultra",
    monthlyRand: 89,
    description: "Spend less time repeating application preparation.",
    highlights: [
      "application_readiness_check",
      "comparison_pack",
      "editable_pdf_drafts",
    ],
  },
] as const satisfies readonly {
  id: LearnerPlanId;
  name: string;
  monthlyRand: number;
  description: string;
  highlights: readonly LearnerFeatureId[];
}[];
