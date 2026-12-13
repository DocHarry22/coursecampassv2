import { getD1 } from "@/db/runtime";
import { apiError } from "@/lib/api-response";
import type { LearnerPlanId as Plan } from "../pricing";
import type { LearnerFeatureId as ID } from "../learner-features";
import { asMode, getFeatureAccess, includesPlan, isFeature, tiers, type Access, type Mode, type Registry } from "./policy";

import {requestPolicy} from "./request";
import {currentPolicy} from "./revisions";
type Change = { plan: Plan; status: "active"|"cancelled"|"expired"; expires_at: string|null; created_at: string };
type Benefit = { id?:string; plan: Plan|null; feature: string|null; source: string; expires_at: string|null };
export type Summary = Access & { policy: Registry; history: Change[]; grants: Benefit[]; status: string };
type Account = { id: string; preview?: Mode };
const current = (expires: string|null,at=Date.now()) => expires === null || Date.parse(expires) > at;
export async function getUserEntitlements(account: Account|null, clock?:{now:Date;policy:Registry}): Promise<Summary> {
  const base = { ...(clock?{policy:clock.policy,degraded:false}:await requestPolicy()), ...asMode(account?.preview ?? (account ? "free" : "guest")), history: [], grants: [] };
  if (!account || account.preview) return { ...base, status: account ? "Simulation" : "Guest" };
  try {
    const db = getD1();
    const [events, benefits, retained] = await Promise.all([
      db.prepare("SELECT plan,status,expires_at,created_at FROM subscription_events WHERE owner_id=? ORDER BY sequence DESC LIMIT 20").bind(account.id).all<Change>(),
      db.prepare("SELECT id,plan,feature,source,expires_at FROM feature_grants WHERE owner_id=? AND revoked_at IS NULL").bind(account.id).all<Benefit>(),
      db.prepare(`SELECT feature,minimum,basis,expires_at FROM retained_features r
        WHERE r.owner_id=? AND r.revision<=? AND (r.basis NOT LIKE 'event:%' OR NOT EXISTS (
          SELECT 1 FROM subscription_events e WHERE e.owner_id=r.owner_id
          AND e.sequence>CAST(substr(r.basis,7) AS INTEGER)
          AND (e.status!='active' OR instr('free plus pro ultra',e.plan)<instr('free plus pro ultra',r.minimum)
          OR EXISTS (SELECT 1 FROM subscription_events previous WHERE previous.owner_id=e.owner_id
            AND previous.sequence=(SELECT MAX(sequence) FROM subscription_events WHERE owner_id=e.owner_id AND sequence<e.sequence)
            AND julianday(previous.expires_at)<=julianday(e.created_at)))
        ))`).bind(account.id,Number(base.policy.version.split(".")[1])).all<{feature:ID;minimum:Plan;basis:string;expires_at:string|null}>(),
    ]);
    const latest = events.results[0];
    const active = latest?.status === "active" && current(latest.expires_at,clock?.now.getTime()) && tiers.includes(latest.plan);
    let plan: Plan = active ? latest.plan : "free";
    const grants = benefits.results.filter(g => current(g.expires_at,clock?.now.getTime()));
    for (const grant of grants) if (grant.plan && tiers.includes(grant.plan) && includesPlan(grant.plan,plan)) plan = grant.plan;
    const earned=new Set<string>();
    for (const r of retained.results) {
      if(!isFeature(r.feature)||!current(r.expires_at,clock?.now.getTime())||!tiers.includes(r.minimum)||earned.has(r.feature))continue;
      const valid=r.basis==="account" || (r.basis.startsWith("event:") && active && includesPlan(latest.plan,r.minimum))
        || grants.some(g=>g.plan && "grant:"+g.id===r.basis && includesPlan(g.plan,r.minimum));
      if(valid){
        earned.add(r.feature);
        grants.push({feature:r.feature,plan:null,source:"Retained benefit · "+r.feature,expires_at:r.expires_at});
      }
    }
    return { ...base, plan, history: events.results, grants,
      benefits: grants.map(g => g.feature).filter((v): v is ID => !!v && isFeature(v)),
      status: !latest ? "Active" : active ? "Active" : latest.status === "cancelled" ? "Cancelled" : "Expired" };
  } catch {
    console.warn("entitlement lookup unavailable");
    return { ...base, status: "Unable to verify paid benefits", degraded: true };
  }
}
// Trusted integration only. No HTTP endpoint or contact/enquiry flow can call this.
export async function recordVerifiedChange(owner: string, event: {
  id: string; verified: boolean; plan: Plan; status: Change["status"]|"failed"|"pending"; expires: string|null;
  previousSequence: number;
}) {
  if (!event.verified || !event.id || !tiers.includes(event.plan) ||
      !["active","expired","cancelled"].includes(event.status) ||
      (event.status === "active" && !current(event.expires))) return false;
  const registry=await currentPolicy();
  const result = await getD1().prepare(`INSERT INTO subscription_events
    (event_id,owner_id,plan,status,expires_at,created_at,revision)
    SELECT ?,?,?,?,?,?,? WHERE (SELECT COALESCE(MAX(sequence),0) FROM subscription_events WHERE owner_id=?)=?
    ON CONFLICT(event_id) DO NOTHING`).bind(event.id,owner,event.plan,event.status,event.expires,
      new Date().toISOString(),registry.version,owner,event.previousSequence).run();
  return result.meta.changes === 1;
}
export function decisionError(d:ReturnType<typeof getFeatureAccess>){

  if (d.allowed) return null;
  console.info("feature decision", d.id, d.reason);
  return apiError(d.reason === "SERVICE_UNAVAILABLE" ? 503 : d.reason === "AUTH_REQUIRED" ? 401 : 403,
    d.reason, d.status === "planned" ? "This feature is still in development." :
      d.reason === "SERVICE_UNAVAILABLE" ? "Please try again later." : "This tool requires eligible access. See My plan for details.");
}
export async function requireFeatureAccess(account:Account|null,id:ID){
  return decisionError(getFeatureAccess(await getUserEntitlements(account),id));
}
export function clientAccess({signedIn,plan,benefits,degraded,policy}:Summary){
  return {signedIn,plan,benefits,degraded,policy};
}
