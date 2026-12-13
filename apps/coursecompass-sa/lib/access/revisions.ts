import {getD1} from "@/db/runtime";
import {registry,tiers,type Registry} from "./policy";
import {assigned,changes,InvalidPolicy,validateRules,type Action,type Revision,type Workspace} from "./registry";

type Row=Omit<Revision,"policy">&{policy:string};
const baseline:Revision={sequence:0,action:"baseline",base:0,source:null,actor:"CourseCompass",reason:"Reviewed v44 catalogue",created_at:"2026-12-12",policy:validateRules(registry.rules,registry.version)};
const columns="sequence,action,base,source,actor,reason,created_at,policy";
const published="action IN ('publish','restore')";
export const version=(sequence:number)=>"v44."+sequence;
function decode(row:Row):Revision {
  return {...row,policy:validateRules(JSON.parse(row.policy),version(row.sequence))};
}
// Only immutable catalogue snapshots can be reused. Always check the D1 head.
// Key by full content as isolated databases may share a sequence number.
let cached:{key:string;policy:Registry}|undefined;
export async function currentPolicy(){
  const rows=await getD1().prepare("SELECT sequence,policy FROM plan_revisions WHERE "+published+" ORDER BY sequence DESC LIMIT 2").all<Pick<Row,"policy"|"sequence">>();
  for(const row of rows.results){
    try{
      const key=row.sequence+"|"+row.policy;
      if(cached?.key!==key) cached={key,policy:validateRules(JSON.parse(row.policy),version(row.sequence))};
      return cached.policy;
    }catch{console.warn("Rejected invalid plan revision",row.sequence);}
  }
  if(rows.results.length) throw Error("No valid catalogue");
  return baseline.policy;
}
export async function workspace():Promise<Workspace>{
  const {results}=await getD1().prepare(`SELECT ${columns},
    (SELECT actor FROM plan_revisions d WHERE d.sequence=p.source AND d.action='draft') draftActor,
    (SELECT reason FROM plan_revisions d WHERE d.sequence=p.source AND d.action='draft') draftReason
    FROM plan_revisions p WHERE ${published} OR sequence=(SELECT MAX(sequence) FROM plan_revisions)
    ORDER BY sequence DESC`).all<Row>();
  const history:Revision[]=[], rejected:number[]=[];
  let draft:Revision|null=null;
  for(const row of results){
    if(row.action==="discard")continue;
    try{
      const revision=decode(row);
      if(row.action==="draft")draft=revision;
      else history.push(revision);
    }catch{rejected.push(row.sequence);}
  }
  history.push(baseline);
  return {head:results[0]?.sequence??0,active:history[0],draft,history,rejected};
}
export class Conflict extends Error {}
export type Command={action:Action;head:number;reason:string;rules?:unknown;source?:number};

// Evaluate every affected source at the same transaction boundary as activation.
// A retention row cannot outlive its grant or an uninterrupted paid entitlement.
function continuity(before:Registry,after:Registry,token:string,now:string){
  const losses=changes(before,after).flatMap(feature=>{
    const old=before.rules[feature], next=after.rules[feature];
    if(old.status==="planned" || old.unassigned) return [];
    return tiers.filter(t=>assigned(old,t)&&!assigned(next,t)).map(t=>({feature,t,min:old.minimumPlan}));
  });
  if(!losses.length) return [];
  return [getD1().prepare(`WITH losses AS (
    SELECT json_extract(value,'$.feature') feature,json_extract(value,'$.t') tier,json_extract(value,'$.min') minimum FROM json_each(?)
  ), rights AS (
    SELECT owner_id,plan,'event:'||sequence basis,expires_at FROM subscription_events s
      WHERE status='active' AND (expires_at IS NULL OR julianday(expires_at)>julianday(?))
      AND sequence=(SELECT MAX(sequence) FROM subscription_events WHERE owner_id=s.owner_id)
    UNION ALL SELECT owner_id,plan,'grant:'||id,expires_at FROM feature_grants
      WHERE revoked_at IS NULL AND (expires_at IS NULL OR julianday(expires_at)>julianday(?))
    UNION ALL SELECT id,'free','account',NULL FROM user_accounts WHERE status='active'
  ) INSERT INTO retained_features(owner_id,revision,feature,minimum,basis,expires_at)
    SELECT rights.owner_id,p.sequence,l.feature,l.minimum,rights.basis,rights.expires_at
    FROM plan_revisions p JOIN losses l JOIN rights ON rights.plan=l.tier WHERE p.token=?`)
    .bind(JSON.stringify(losses),now,now,token)];
}
export async function commitPolicy(command:Command,actor:string){
  const {head,active,draft,history}=await workspace();
  const {action,source,reason}=command;
  if(head!==command.head)throw new Conflict();
  const activating=action==="publish"||action==="restore";
  let policy=active.policy;
  if(action==="draft") policy=validateRules(command.rules,"draft");
  if(action==="discard"&&!draft)throw new Conflict();
  if(action==="publish"){
    if(!draft || draft.base!==active.sequence || source!==draft.sequence)throw new Conflict();
    policy=draft.policy;
  }
  if(action==="restore"){
    if(draft)throw new InvalidPolicy("Publish or discard the draft before restoring another revision.");
    const prior=history.find(h=>h.sequence===source);
    if(!prior)throw new InvalidPolicy("Choose a published revision.");
    policy=prior.policy;
  }
  if(action!=="discard"&&!changes(active.policy,policy).length)throw new InvalidPolicy("No changes to apply.");
  const token=crypto.randomUUID(),now=new Date().toISOString(),db=getD1();
  const insert=db.prepare(`INSERT INTO plan_revisions(token,action,base,source,actor,reason,created_at,policy)
    SELECT ?,?,?,?,?,?,?,? WHERE (SELECT COALESCE(MAX(sequence),0) FROM plan_revisions)=?`)
    .bind(token,action,active.sequence,source??draft?.sequence??null,actor,reason,now,JSON.stringify(policy.rules),head);
  const result=await db.batch([insert,...(activating?continuity(active.policy,policy,token,now):[])]);
  if(result.some(r=>!r.success))throw Error("Transaction failed");
  if(result[0].meta.changes!==1)throw new Conflict();
  return workspace();
}

