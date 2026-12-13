import { catalogueFixture } from "./catalogue-fixture.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {historical as reference,historicalV51,audiences,reviewed,expected,checkFixture,candidate,moved,movedTotals} from "./reviewed-plans.mjs";

const tiers=["free","plus","pro","ultra"];
const privateIds="academic_profile saved_choices private_application_profile guided_application manual_application_tracker funding_watch account_data_controls source_corrections".split(" ");
const account={id:"student-1",email:"learner@example.test"};
const hash=v=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const fixtures=()=>{
 const f=catalogueFixture(), db=f.sqlite;
 db.exec(`INSERT INTO user_accounts VALUES('student-1','learner@example.test','Learner','learner','active','today','today','today');
 INSERT INTO academic_profiles(id,user_email,label,grade,exam_stage,subjects_json,preferences_json,created_at,updated_at)
 VALUES('marks','learner@example.test','Trial','12','trial','[{"subjectId":"mathematics","mark":84}]','{"language":"en"}','now','now');
 INSERT INTO favourites VALUES('saved','learner@example.test','programme','beng','now');
 INSERT INTO application_records(id,user_email,institution_id,programme_id,status,application_number,checklist_json,created_at,updated_at)
 VALUES('progress','learner@example.test','wits','beng','submitted','Ref1','["task completed"]','now','now');
 INSERT INTO resource_bookmarks VALUES('student-1','guide-1','now');
 INSERT INTO library_pack_progress VALUES('student-1','guide-1','English','["paper"]','now');
 INSERT INTO funding_applications(id,user_email,funding_id,window_id,checklist_json,created_at,updated_at)
 VALUES('funding','learner@example.test','scholarship','2027','["done"]','now','now');
 INSERT INTO funding_notifications(id,user_email,event_key,title,href,created_at) VALUES('alert','learner@example.test','open','Application open','/bursaries','now');
 INSERT INTO funding_watches(id,user_email,filters_json,created_at) VALUES('watch','learner@example.test','{"type":"bursary"}','now');
 INSERT INTO learner_application_profiles(owner_id,encrypted_payload,consent_version,completed_at,created_at,updated_at)
 VALUES('student-1','opaque-fixture','v1','now','now','now');
 INSERT INTO feature_grants(id,owner_id,feature,source) VALUES('existing','student-1','editable_pdf_drafts','sponsored');`);
 f.setUser(account);
 return {...f,...f.load("lib/access/server.ts"),...f.load("lib/access/policy.ts")};
};
test("235 v44 and 245 v51 historical decisions and two reviewed six-audience matrices",()=>{
 const {ids,asMode,getFeatureAccess,registry}=fixtures();
 checkFixture();
 assert.deepEqual(JSON.parse(fs.readFileSync("lib/access/reference.json","utf8")),candidate);
 assert.deepEqual([...ids].sort(),Object.keys(candidate).sort());
 const v44=structuredClone(registry);
 for(const [id,[minimumPlan,status]] of Object.entries(reference))Object.assign(v44.rules[id],{minimumPlan,status});
 let n=0;
 for(const mode of ["guest",...tiers]){
  let total=0;
  for(const [id,[min,status]] of Object.entries(reference)){
   const result=getFeatureAccess(asMode(mode),id,{},v44);
   const included=tiers.indexOf(min)<=Math.max(0,tiers.indexOf(mode));
   const allowed=included&&status!=="planned"&&!(mode==="guest"&&privateIds.includes(id));
   assert.deepEqual([result.minimumPlan,result.status,result.included,result.allowed],[min,status,included,allowed],mode+id);
   total+=+result.included;n++;
  }
  assert.equal(total,[23,31,39,47][Math.max(0,tiers.indexOf(mode))]);
 }
 assert.equal(n,235);
 const v51=structuredClone(registry);
 for(const [id,[minimumPlan,status]] of Object.entries(historicalV51))Object.assign(v51.rules[id],{minimumPlan,status});
 let stage06Decisions=0;
 for(const mode of audiences.slice(0,5))for(const id of Object.keys(historicalV51)){
   const actual=getFeatureAccess(asMode(mode),id,{},v51),want=expected(mode,id,historicalV51);
   assert.deepEqual([actual.minimumPlan,actual.status,actual.included,actual.allowed],[want.minimumPlan,want.status,want.included,want.allowed],"v51 "+mode+id);
   stage06Decisions++;
 }
 assert.equal(stage06Decisions,245);
 for(const [matrix,totals] of [[candidate,reviewed],[moved,movedTotals]]){
   const config=structuredClone(registry);
   if(matrix===moved)config.rules.paired_application_companion.minimumPlan="pro";
   let decisions=0;
   for(const [i,mode] of audiences.entries()){
     let included=0,allowed=0;
     for(const id of ids){
       const d=getFeatureAccess(asMode(mode),id,{},config),want=expected(mode,id,matrix);
       assert.deepEqual([d.minimumPlan,d.status,d.included,d.allowed],[want.minimumPlan,want.status,want.included,want.allowed],mode+id);
       included+=Number(d.included);allowed+=Number(d.allowed);decisions++;
     }
     assert.deepEqual([included,allowed],[totals.included[i],totals.allowed[i]],mode);
   }
   assert.equal(decisions,totals.size*6);
 }
 for(const flag of ["consent","supported","owned","permitted"])assert.equal(getFeatureAccess(asMode("inspection"),"editable_pdf_drafts",{[flag]:false}).allowed,false);
 const rules={...registry.rules,course_comparison:{minimumPlan:"plus",status:"unavailable"}};
 assert.equal(getFeatureAccess(asMode("ultra"),"course_comparison",{},{...registry,rules}).allowed,false);
 rules.course_comparison.status="available";
 assert.equal(getFeatureAccess(asMode("plus"),"course_comparison",{},{...registry,rules}).allowed,true);
 assert.equal(getFeatureAccess(asMode("free"),"course_comparison",{},{...registry,rules}).allowed,false);
});
const read=db=>Object.fromEntries(["user_accounts","academic_profiles","favourites","application_records","resource_bookmarks","library_pack_progress","funding_applications","funding_notifications","funding_watches","learner_application_profiles","feature_grants"].map(table=>{
 const rows=db.prepare("SELECT * FROM "+table).all();
 return [table,{ids:rows.map(r=>r.id??[r.owner_id,r.resource_id]),count:rows.length,sha256:hash(rows)}];
}));
for(const [i,from] of tiers.entries())for(const to of tiers.slice(i+1))test("preservation "+from+" to "+to,async()=>{
 const f=fixtures();
 const seq=()=>f.sqlite.prepare("SELECT COALESCE(MAX(sequence),0) n FROM subscription_events").get().n;
 const change=(id,plan,status="active",verified=true)=>f.recordVerifiedChange(account.id,{id,plan,status,verified,expires:null,previousSequence:seq()});
 const plan=async()=> (await f.getUserEntitlements(account)).plan;
 assert.equal(await plan(),"free");
 if(i)assert.equal(await change("baseline",from),true);
 assert.equal(await plan(),from);
 const before=read(f.sqlite);
 for(const status of ["pending","failed"])assert.equal(await change("skip",to,status),false);
 assert.equal(await change("interrupt",to,"active",false),false);
 assert.equal(await plan(),from);
 assert.equal(await change("verified",to),true);
 assert.equal(await change("verified",to),false);
 assert.equal(await plan(),to);
 f.setUser(null);
 assert.equal((await f.getUserEntitlements(null)).signedIn,false);
 f.setUser(account);
 assert.equal(await plan(),to);
 assert.deepEqual(read(f.sqlite),before);
 assert.equal(await change("end",to,"expired"),true);
 assert.equal(await plan(),"free");
 assert.equal((await f.getUserEntitlements(account)).benefits[0],"editable_pdf_drafts");
 assert.equal(await change("reactivate",to),true);
 assert.equal(await plan(),to);
 assert.equal(await change("stop",to,"cancelled"),true);
 assert.equal(await plan(),"free");
 assert.deepEqual(read(f.sqlite),before);
 console.log("CONTINUITY",from,to,hash(before),hash(read(f.sqlite)));
 if(process.env.CC_RESULTS)fs.writeFileSync(process.env.CC_RESULTS+"/"+from+"-"+to+".json",JSON.stringify({from,to,before,after:read(f.sqlite),events:f.sqlite.prepare("SELECT * FROM subscription_events").all()},null,2));
});
test("migration, rerun, isolated reverse and reapply",()=>{
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE user_accounts(id TEXT PRIMARY KEY); INSERT INTO user_accounts VALUES ('existing')");
 const sql=fs.readFileSync("drizzle/0009_access.sql","utf8");
 db.exec(sql);db.exec(sql);
 db.exec("DROP TABLE plan_previews;DROP TABLE feature_grants;DROP TABLE subscription_events;");
 db.exec(sql);
 assert.equal(db.prepare("SELECT id FROM user_accounts").get().id,"existing");
});
test("Free denies pairing, keeps practice, and stale or unavailable benefits fail closed",async()=>{
 const f=fixtures();
 const route=f.load("app/api/v1/me/application-companion/route.ts");
 const req=value=>new Request("https://example.test/",{method:"POST",headers:{"Content-Type":"application/json",origin:"https://example.test"},body:JSON.stringify(value)});
 const pair={action:"pair",deviceId:crypto.randomUUID(),name:"test",deviceKey:"f".repeat(64),consent:true};
 assert.equal((await route.POST(req({...pair,plan:"ultra"}))).status,403);
 f.sqlite.exec("UPDATE feature_grants SET expires_at='2001-01-01'");
 assert.equal((await f.requireFeatureAccess(account,"editable_pdf_drafts")).status,403);
 f.sqlite.exec("INSERT INTO feature_grants(id,owner_id,plan,source) VALUES('sponsor','student-1','ultra','school')");
 assert.equal((await route.POST(req(pair))).status,200);
 f.sqlite.exec("UPDATE feature_grants SET revoked_at='today'");
 assert.equal((await route.POST(req({action:"revoke",kind:"device",id:pair.deviceId}))).status,200);
 f.sqlite.exec("DROP TABLE feature_grants");
 assert.equal((await route.POST(req(pair))).status,503);
 assert.equal(await f.requireFeatureAccess(account,"funding_watch"),null);
});

test("Stage 02 policy version fallback, bulk planning, release ceiling, discard and recovery",async()=>{
  const f=fixtures(), {commitPolicy,currentPolicy,workspace}=f.load("lib/access/revisions.ts");
  const actor="staff@example.test";
  let rules=structuredClone((await currentPolicy()).rules);
  rules.course_comparison.minimumPlan="free";
  rules.course_comparison.status="planned"; // Preserve earlier draft snapshots on upgrade.
  rules.funding_comparison.status="planned";
  rules.funding_comparison.minimumPlan="free";
  const save=(head,rules)=>commitPolicy({head,action:"draft",rules,reason:"Review future tools"},actor);
  const publish=(head)=>commitPolicy({head,action:"publish",source:head,reason:"Approve reviewed assignment"},actor);
  for(const id of ["study_pack","resource_library"]){
    const invalid=structuredClone(rules);
    invalid[id].minimumPlan="plus";
    await assert.rejects(save(0,invalid),/protected on Free|same or a lower plan/);
  }
  await assert.rejects(save(0,rules),/same or a lower plan/);
  rules.comparison_pack.status="planned"; // Earlier snapshots hold the dependent report too.
  const first=await save(0,rules);
  assert.equal(first.active.policy.rules.course_comparison.minimumPlan,"plus");
  assert.equal(first.draft.policy.rules.course_comparison.minimumPlan,"free");
  await commitPolicy({action:"discard",head:1,reason:"Restart test"},actor);
  assert.equal((await workspace()).draft,null);
  await assert.rejects(publish(1));
  await save(2,rules);await publish(3);
  const a=await f.getUserEntitlements(account);
  for(const id of ["course_comparison","funding_comparison"]){
    const d=f.getFeatureAccess(a,id);
    assert.deepEqual([d.included,d.allowed,d.reason],[true,false,"PLANNED"]);
  }
  assert.equal((await workspace()).active.draftActor,actor);
  rules.editable_pdf_drafts.unassigned=true;
  await save(4,rules);await publish(5);
  assert.equal(await f.requireFeatureAccess(account,"editable_pdf_drafts"),null);
  assert.equal(f.getFeatureAccess(f.asMode("ultra"),"editable_pdf_drafts",{},await currentPolicy()).allowed,false);
  delete rules.editable_pdf_drafts.unassigned;
  rules.editable_pdf_drafts.status="unavailable";
  await save(6,rules);await publish(7);
  assert.equal((await f.requireFeatureAccess(account,"editable_pdf_drafts")).status,403);
  rules.editable_pdf_drafts.status="preview";
  await save(8,rules);await publish(9);
  assert.equal(await f.requireFeatureAccess(account,"editable_pdf_drafts"),null);
  f.sqlite.exec("UPDATE plan_revisions SET policy='{}' WHERE sequence=10");
  assert.equal((await currentPolicy()).version,"v44.8");
  assert.deepEqual((await workspace()).rejected,[10]);
  assert.equal((await f.requireFeatureAccess(account,"editable_pdf_drafts")).status,403);
  await commitPolicy({action:"restore",head:10,source:0,reason:"Recover from invalid revision"},actor);
  assert.equal((await currentPolicy()).version,"v44.11");
  assert.equal(await f.requireFeatureAccess(account,"editable_pdf_drafts"),null);
});
test("Stage 02 migration reversal leaves subscription, grant, preview and learner tables intact",()=>{
  const f=fixtures(), db=f.sqlite, before=read(db);
  db.exec("DROP TABLE plan_preview_pins; DROP TABLE retained_features; DROP TABLE plan_revisions;");
  db.exec(fs.readFileSync("drizzle/0013_plan_registry.sql","utf8"));
  assert.deepEqual(read(db),before);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
  for(const name of ["plan_previews","subscription_events","plan_revisions","retained_features","plan_preview_pins"])
    assert.equal(db.prepare("SELECT count(*) n FROM "+name).get().n,0);
});
test("Stage 02 reduced-motion and keyboard focus rules cover plan dialogs and actions",()=>{
  const css=fs.readFileSync("app/admin/plans/plans.css","utf8"),shared=fs.readFileSync("app/components/access/access.css","utf8");
  assert.match(css,/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\.pr \*\{transition:none!important;animation:none!important;transform:none!important/);
  assert.match(shared,/\.pa-wrap :focus-visible\{outline:3px solid/);
  assert.match(shared,/@media\(prefers-reduced-motion:reduce\)\{\.pa-action,\.pa-tile,\.pa-modal\[open\]\{transition:none;animation:none/);
  assert.match(fs.readFileSync("app/components/access/FeatureGate.tsx","utf8"),/matchMedia\("\(prefers-reduced-motion: reduce\)"\).matches\) return el.close\(\)/);
});


test("Stage 07 independent grants, paused comparison and previous planned snapshots",()=>{
 const f=fixtures(),{validateRules}=f.load("lib/access/registry.ts");
 const scenarioIds=["subject_scenarios","pathway_alternatives","planning_scenarios"];
 const held=structuredClone(f.registry.rules);
 for(const id of scenarioIds)held[id].status="planned";
 const old=validateRules(held,"v44.14");
 for(const id of scenarioIds)assert.equal(f.getFeatureAccess(f.asMode("ultra"),id,{},old).reason,"PLANNED");
 const paused=structuredClone(f.registry.rules);
 paused.course_comparison.status="unavailable";paused.intake_comparison.status="unavailable";
 paused.comparison_pack.unassigned=true; // Its planned dependency is off catalogue for this valid pause.
 const policy=validateRules(paused,"v44.15");
 for(const id of scenarioIds){
   assert.equal(f.getFeatureAccess({...f.asMode("free"),benefits:[id]},id,{},policy).allowed,true,id);
   for(const other of scenarioIds.filter(other=>other!==id))
     assert.equal(f.getFeatureAccess({...f.asMode("free"),benefits:[id]},other,{},policy).allowed,false,id+" does not grant "+other);
   assert.equal(f.getFeatureAccess(f.asMode("plus"),id,{},policy).allowed,true,id);
   assert.equal(f.getFeatureAccess({...f.asMode("plus"),degraded:true},id,{},policy).reason,"SERVICE_UNAVAILABLE",id);
   assert.deepEqual(policy.rules[id].dependsOn,[]);
 }
});
