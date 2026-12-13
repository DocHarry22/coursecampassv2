import { catalogueAccess } from "@/lib/access/catalogue";
import type {LearnerFeatureId} from "@/lib/learner-features";
import {FeatureGate} from "./FeatureGate";

export async function FeatureSection({id}:{id:LearnerFeatureId}){
  const access = await catalogueAccess();
  return <div className="pa-section"><FeatureGate id={id} access={access}/></div>;
}
