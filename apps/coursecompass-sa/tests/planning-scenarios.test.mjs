import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {catalogueFixture} from "./catalogue-fixture.mjs";

const nwu="cc-nwu-potchefstroom-chemical-contact-2027",wits="cc-wits-chemical-contact-2027";
const subjects=["home-language","first-additional-language","mathematics","life-orientation","physical-sciences","geography","information-technology"]
  .map((subjectId,i)=>({subjectId,mark:[60,60,59,90,70,70,70][i],...i<2?{subjectName:["English Home Language","Setswana First Additional Language"][i]}:{}}));
const baseline={subjects,qualificationSystem:"NSC",bachelorsEntry:true};
const scenario={...baseline,subjects:subjects.map(s=>s.subjectId==="mathematics"?{...s,mark:60}:s)};
const input={name:"My backup",kind:"backup",offeringIds:[nwu,wits],baseline,scenario};
function setup(){
  const f=catalogueFixture(),api=f.load("app/api/v1/me/planning-scenarios/route.ts");
  const account=(name,plan="plus")=>{
    const user={id:name,email:name+"@example.test",displayName:name,role:"learner",status:"active",createdAt:"2026-12-13"};
    f.sqlite.prepare("INSERT OR IGNORE INTO user_accounts(id,email,display_name,role,status,created_at,updated_at,last_login_at) VALUES(?,?,?,'learner','active','now','now','now')").run(user.id,user.email,name);
    if(plan!=="free")f.sqlite.prepare("INSERT OR IGNORE INTO feature_grants(id,owner_id,plan,source) VALUES(?,?,?,'Stage 07 fixture')").run(name+"-grant",name,plan);
    f.setUser(user);return user;
  };
  const call=(method,body,headers={})=>api[method](method==="GET"?undefined:new Request("http://localhost/api/v1/me/planning-scenarios",{
    method,headers:{"content-type":"application/json",origin:"http://localhost",...headers},body:JSON.stringify(body)}));
  return {...f,account,call,api};
}
async function data(response,status=200){assert.equal(response.status,status);return (await response.json()).data;}
test("Stage 07 plans · restore, rename, duplicate, update and deliberate deletion preserve original profile",async()=>{
  const f=setup(),owner=f.account("owner");
  f.sqlite.prepare("INSERT INTO academic_profiles(id,user_email,label,grade,exam_stage,subjects_json,created_at,updated_at) VALUES('original',?,'Trial','12','Trial',?,'before','before')")
    .run(owner.email,JSON.stringify(subjects));
  const original=f.sqlite.prepare("SELECT * FROM academic_profiles").all();
  const created=(await data(await f.call("POST",input),201)).plan;
  assert.equal(created.revision,1);assert.deepEqual(created.baseline,baseline);assert.deepEqual(created.scenario,scenario);
  assert.deepEqual(created.choices.map(c=>c.id),input.offeringIds);assert.ok(created.choices.every(c=>c.available));
  f.setUser(null);assert.equal((await f.call("GET")).status,401);
  f.setUser(owner);assert.equal((await data(await f.call("GET"))).plans[0].id,created.id);
  const renamed=(await data(await f.call("PATCH",{id:created.id,expectedRevision:1,name:"Preferred route"}))).plan;
  assert.equal(renamed.name,"Preferred route");assert.equal(renamed.revision,2);
  const copy=(await data(await f.call("POST",{duplicateId:created.id,expectedRevision:2,name:"Lower-cost research"}),201)).plan;
  assert.notEqual(copy.id,created.id);assert.equal(copy.revision,1);assert.deepEqual(copy.scenario,scenario);
  const revised=(await data(await f.call("PUT",{...input,id:copy.id,expectedRevision:1,kind:"lower-cost",offeringIds:[wits]}))).plan;
  assert.equal(revised.kind,"lower-cost");assert.equal(revised.revision,2);assert.deepEqual(revised.choices.map(c=>c.id),[wits]);
  assert.equal((await f.call("DELETE",{id:copy.id,expectedRevision:2})).status,422);
  assert.equal((await data(await f.call("GET"))).plans.length,2);
  await data(await f.call("DELETE",{id:copy.id,expectedRevision:2,confirm:"REMOVE PLAN"}));
  assert.equal((await data(await f.call("GET"))).plans.length,1);
  assert.deepEqual(f.sqlite.prepare("SELECT * FROM academic_profiles").all(),original);
});
test("Stage 07 plans · only the owner can list, rename, duplicate, overwrite or remove a plan",async()=>{
  const f=setup(),owner=f.account("alice"),plan=(await data(await f.call("POST",input),201)).plan;
  f.account("bob");assert.deepEqual((await data(await f.call("GET"))).plans,[]);
  for(const [method,body] of [["PATCH",{id:plan.id,expectedRevision:1,name:"Stolen"}],
    ["PUT",{...input,id:plan.id,expectedRevision:1}],["POST",{duplicateId:plan.id,expectedRevision:1,name:"Stolen copy"}],
    ["DELETE",{id:plan.id,expectedRevision:1,confirm:"REMOVE PLAN"}]])assert.equal((await f.call(method,body)).status,404);
  f.setUser(owner);assert.equal((await data(await f.call("GET"))).plans[0].name,"My backup");
});
test("Stage 07 plans · concurrent edits are atomic and stale copies/removal cannot win",async()=>{
  const f=setup();f.account("editor");const plan=(await data(await f.call("POST",input),201)).plan;
  const replies=await Promise.all([f.call("PATCH",{id:plan.id,expectedRevision:1,name:"Tab A"}),f.call("PATCH",{id:plan.id,expectedRevision:1,name:"Tab B"})]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
  for(const [method,body] of [["PUT",{...input,id:plan.id,expectedRevision:1}],
    ["POST",{duplicateId:plan.id,expectedRevision:1,name:"Stale copy"}],
    ["DELETE",{id:plan.id,expectedRevision:1,confirm:"REMOVE PLAN"}]]){
      const r=await f.call(method,body);assert.equal(r.status,409);assert.equal((await r.json()).error.code,"VERSION_CONFLICT");
    }
  const latest=(await data(await f.call("GET"))).plans[0];assert.equal(latest.revision,2);assert.ok(["Tab A","Tab B"].includes(latest.name));
});
test("Stage 07 plans · removed programmes remain labelled and cannot be silently resaved",async()=>{
  const f=setup();f.account("withdrawal");const plan=(await data(await f.call("POST",input),201)).plan;
  f.sqlite.prepare("UPDATE content_records SET is_active='false' WHERE id=?").run(wits);
  const loaded=(await data(await f.call("GET"))).plans[0];assert.equal(loaded.choices[1].available,false);assert.equal(loaded.choices[1].id,wits);
  assert.equal((await f.call("PUT",{...input,id:plan.id,expectedRevision:1})).status,409);
  const renamed=(await data(await f.call("PATCH",{id:plan.id,expectedRevision:1,name:"Needs replacement"}))).plan;
  assert.equal(renamed.choices[1].available,false);
  const copy=(await data(await f.call("POST",{duplicateId:plan.id,expectedRevision:2,name:"Copy with removed intake"}),201)).plan;
  assert.equal(copy.choices[1].available,false);
  const revised=(await data(await f.call("PUT",{...input,id:plan.id,expectedRevision:2,offeringIds:[nwu]}))).plan;
  assert.equal(revised.choices.length,1);assert.equal(revised.choices[0].id,nwu);
});
test("Stage 07 plans · invalid marks, combination, ids and oversized name fail without writes",async()=>{
  const f=setup();f.account("validation");
  for(const patch of [{name:" "},{name:"x".repeat(81)},{kind:"anything"},{offeringIds:[]},{offeringIds:[nwu,nwu]},
    {scenario:{...scenario,subjects:[{subjectId:"mathematics",mark:59.5}]}},
    {scenario:{...scenario,subjects:[{subjectId:"mathematics",mark:101}]}},
    {scenario:{...scenario,subjects:[{subjectId:"not-a-subject",mark:60}]}},
    {scenario:{...scenario,subjects:[{subjectId:"mathematics",mark:60},{subjectId:"maths",mark:60}]}},
    {scenario:{...scenario,subjects:[{subjectId:"mathematics",mark:60},{subjectId:"mathematical-literacy",mark:60}]}},
    {scenario:{...scenario,subjects:[{subjectId:"home-language",mark:60,subjectName:"English Home Language"},{subjectId:"first-additional-language",mark:60,subjectName:"English First Additional Language"}]}},
    {ownerId:"someone-else"}])assert.equal((await f.call("POST",{...input,...patch})).status,422,JSON.stringify(patch));
  assert.equal((await f.call("POST",{...input,offeringIds:["not-published"]})).status,409);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS count FROM planning_scenarios").get().count,0);
});
test("Stage 07 plans · 20-plan quota is atomic, limited per owner and recovers after removal",async()=>{
  const f=setup();f.account("quota");
  let first;
  for(let i=0;i<19;i++){const plan=(await data(await f.call("POST",{...input,name:"Plan "+i}),201)).plan;if(!first)first=plan;}
  const replies=await Promise.all([f.call("POST",input),f.call("POST",input)]);assert.deepEqual(replies.map(r=>r.status).sort(),[201,409]);
  assert.equal((await f.call("POST",{duplicateId:first.id,expectedRevision:1,name:"Too many"})).status,409);
  await data(await f.call("DELETE",{id:first.id,expectedRevision:1,confirm:"REMOVE PLAN"}));await data(await f.call("POST",input),201);
  f.account("other-quota");await data(await f.call("POST",input),201);
});
test("Stage 07 plans · downgrade preserves Free shortlist and existing plans; specific grant is independent",async()=>{
  const f=setup(),owner=f.account("downgrade");const plan=(await data(await f.call("POST",input),201)).plan;
  f.sqlite.prepare("INSERT INTO favourites(id,user_email,item_type,item_id,created_at) VALUES('fav',?,'programme',?,'now')").run(owner.email,nwu);
  const shortlist=f.sqlite.prepare("SELECT * FROM favourites").all();
  f.sqlite.prepare("UPDATE feature_grants SET revoked_at='now' WHERE owner_id=?").run(owner.id);
  assert.equal((await f.call("GET")).status,403);assert.equal((await f.call("POST",input)).status,403);
  assert.deepEqual(f.sqlite.prepare("SELECT * FROM favourites").all(),shortlist);
  assert.equal((await f.load("lib/planning/store.ts").listStoredPlans(owner.id)).length,1);
  f.sqlite.prepare("INSERT INTO feature_grants(id,owner_id,feature,source) VALUES('single',?,'planning_scenarios','fixture')").run(owner.id);
  assert.equal((await data(await f.call("GET"))).plans[0].id,plan.id);
  const access=await f.load("lib/access/server.ts").getUserEntitlements(owner);
  assert.equal(f.load("lib/access/policy.ts").getFeatureAccess(access,"course_comparison").allowed,false);
});
test("Stage 07 plans · inspection gives fictional data, write protection and explicit same-origin check",async()=>{
  const f=setup(),owner=f.account("staff");await data(await f.call("POST",input),201);
  f.setUser({...owner,preview:"inspection"});
  const demo=await data(await f.call("GET"));assert.equal(demo.preview,true);assert.equal(demo.plans[0].name,"Fictional backup plan");assert.equal(demo.plans[0].baseline,null);
  assert.equal((await f.call("POST",input)).status,403);f.setUser(owner);
  assert.equal((await f.call("POST",input,{origin:"https://evil.example"})).status,403);
  assert.equal((await f.call("POST",input,{origin:""})).status,403);
  assert.equal((await f.call("POST",input,{"sec-fetch-site":"cross-site"})).status,403);
  assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM planning_scenarios").get().n,1);
});
test("Stage 07 plans · private store outage fails closed and retry recovers without mutation",async()=>{
  const f=setup();f.account("outage");const old=f.db.prepare;
  try{f.db.prepare=sql=>{if(sql.includes("planning_scenarios"))throw Error("Synthetic outage");return old(sql);};
    assert.equal((await f.call("GET")).status,503);assert.equal((await f.call("POST",input)).status,503);
  }finally{f.db.prepare=old;}
  assert.deepEqual((await data(await f.call("GET"))).plans,[]);await data(await f.call("POST",input),201);
});
test("Stage 07 plans · new migration only creates the owner-bound table and index",()=>{
  const migration=readFileSync("drizzle/0014_confused_maelstrom.sql","utf8");
  assert.match(migration,/CREATE TABLE `planning_scenarios`/);assert.doesNotMatch(migration,/^\s*(?:DROP|INSERT|UPDATE|DELETE FROM)\b/m);
});
test("Stage 07 plans · Free account export and deletion include only the owner's plans",async()=>{
  const f=setup(),alice=f.account("export-alice"),alicePlan=(await data(await f.call("POST",input),201)).plan;
  const bob=f.account("export-bob"),bobPlan=(await data(await f.call("POST",{...input,name:"Bob private"}),201)).plan;
  f.setUser(alice);f.sqlite.prepare("UPDATE feature_grants SET revoked_at='now' WHERE owner_id=?").run(alice.id);
  const response=await f.load("app/api/v1/me/export/route.ts").GET();assert.equal(response.status,200);
  const exportData=await response.json();assert.deepEqual(exportData.planningScenarios.map(p=>p.id),[alicePlan.id]);
  assert.deepEqual(exportData.planningScenarios[0].baseline,baseline);assert.ok(!JSON.stringify(exportData).includes(bobPlan.id));
  const removed=await f.load("app/api/v1/me/route.ts").DELETE(new Request("http://localhost/api/v1/me",{
    method:"DELETE",headers:{"content-type":"application/json",origin:"http://localhost"},body:JSON.stringify({confirm:"DELETE MY ACCOUNT"})}));
  assert.equal(removed.status,200);
  assert.deepEqual(f.sqlite.prepare("SELECT id,owner_id FROM planning_scenarios").all().map(p=>({...p})),[{id:bobPlan.id,owner_id:bob.id}]);
});
