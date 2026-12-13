import type {LearnerFeatureId} from "../learner-features";

export const scenarioTools = {
  marks: "subject_scenarios",
  routes: "pathway_alternatives",
  plans: "planning_scenarios",
} as const satisfies Record<string,LearnerFeatureId>;
export type ScenarioKind = keyof typeof scenarioTools;
export const scenarioId = (kind:string) => Object.hasOwn(scenarioTools,kind) ? scenarioTools[kind as ScenarioKind] : null;
