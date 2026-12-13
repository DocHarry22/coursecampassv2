import test from "node:test";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {env} from "./cloudflare-workers-mock.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";
const {db,sqlite,load}=catalogueFixture();env.DB=db;
const worker=(await import("../dist/server/index.js")).default;
const emailHeader="oai-authenticated-user-email",origin="http://localhost";
async function get(path,headers={},body){return worker.fetch(new Request(new URL(path,origin),body===undefined?{headers}:
  {method:"POST",headers:{...headers,"content-type":"application/json",origin},body:JSON.stringify(body)}),
  {ASSETS:{fetch:async()=>new Response("missing",{status:404})}},{waitUntil(){},passThroughOnException(){}});}
async function page(path,headers={}){const response=await get(path,headers);assert.equal(response.status,200,path);
  return parseHTML(await response.text()).document;}
const proof=[];
const subjects=["home-language","first-additional-language","mathematics","life-orientation","physical-sciences","geography","information-technology"]
  .map((subjectId,i)=>({subjectId,mark:[60,60,59,90,70,70,70][i],subjectName:["English Home Language","Setswana First Additional Language"][i]}));
const row=(doc,id)=>doc.querySelector('[data-tool="'+id+'"]');
const result=(doc,id)=>row(doc,id)?.getAttribute("data-action");


test("Stage 07 Products, guides, account and direct scenario operations agree for each entitlement",async()=>{
  const tools={subject_scenarios:"marks",pathway_alternatives:"routes",planning_scenarios:"plans"};
  const cases=[
    {name:"guest",plan:null}, {name:"free",plan:"free"}, {name:"plus",plan:"plus"},
    {name:"pro",plan:"pro"}, {name:"ultra",plan:"ultra"}, {name:"expired",plan:"expired"},
    ...Object.keys(tools).map(id=>({name:id,plan:"free",benefit:id})),
    {name:"comparison_only",plan:"free",benefit:"course_comparison"},
  ];
  for(const fixture of cases){
    const headers=fixture.plan?{[emailHeader]:"scenario-product-"+fixture.name+"@example.test"}:{};
    if(fixture.plan){
      const account=(await (await get("/api/v1/me",headers)).json()).data.user.id;
      if(fixture.plan!=="free")sqlite.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES (?,?,?,?,?,'stage07')")
        .run(crypto.randomUUID(),account,fixture.plan==="expired"?"plus":fixture.plan,fixture.plan==="expired"?"expired":"active","2026-12-13");
      if(fixture.benefit)sqlite.prepare("INSERT INTO feature_grants(id,owner_id,feature,source) VALUES (?,?,?,'stage07 synthetic')")
        .run(crypto.randomUUID(),account,fixture.benefit);
    }
    const product=await page("/product",headers);
    assert.match(row(product,"subject_scenarios").textContent,/Fictional example.*59% to 60%/);
    for(const [id,kind] of Object.entries(tools)){
      const included=["plus","pro","ultra"].includes(fixture.plan)||fixture.benefit===id;
      assert.equal(result(product,id),included?"open":"locked",fixture.name+" "+id);
      assert.equal(row(product,id).closest(".tf-main")?.querySelector("[data-tool]")?.dataset.tool,id,"independently discoverable card");
      if(included)assert.equal(row(product,id).querySelector("a.tf-open").textContent,row(product,id).querySelector("h3").textContent);
      const response=await get("/api/v1/scenarios/"+kind,headers);
      assert.equal(response.status,included?200:fixture.plan?403:401,fixture.name+" "+kind);
      assert.match(response.headers.get("cache-control")??"",/private.*no-store/);
      proof.push({mode:fixture.name,feature:id,action:result(product,id),api:response.status,result:"PASS"});
      const direct=await page("/scenarios/"+kind,headers);
      assert.equal(direct.querySelector("[data-scenario]").dataset.decision,included?"ALLOWED":fixture.plan?"SUBSCRIPTION_REQUIRED":"AUTH_REQUIRED");
      for(const guide of ["/product/aps-calculator","/product/course-matching"]){
        const card=(await page(guide,headers)).querySelector('[data-feature="'+id+'"]');
        assert.ok(card,guide+id);assert.equal(card.dataset.decision,included?"ALLOWED":fixture.plan?"SUBSCRIPTION_REQUIRED":"AUTH_REQUIRED");
      }
    }
    assert.equal((await get("/api/v1/me/features/aps_calculator",headers)).status,200);
    assert.equal((await get("/api/v1/me/features/career_interest_match",headers)).status,200);
  }
});

test("Stage 07 administrator inspection is fictional, read-only and independent of saved staff profiles",async()=>{
  const identity={[emailHeader]:"scenario-inspection@example.test"};
  await get("/api/v1/me",identity);
  sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(identity[emailHeader]);
  assert.equal((await get("/api/v1/me/profiles",identity,{subjects,label:"Staff private results",grade:"12",examStage:"Trial"})).status,201);
  const preview=await get("/api/plan-preview",identity,{mode:"inspection"});
  assert.equal(preview.status,200);
  const headers={...identity,cookie:preview.headers.get("set-cookie").split(";")[0]};
  const doc=await page("/product",headers);
  for(const [id,kind] of [["subject_scenarios","marks"],["pathway_alternatives","routes"],["planning_scenarios","plans"]]){
    assert.equal(result(doc,id),"open");
    assert.equal((await get("/api/v1/scenarios/"+kind,headers)).status,200);
  }
  assert.equal((await get("/api/v1/me/planning-scenarios",headers,{})).status,403);
  const response=await get("/api/v1/scenarios/marks?profiles=1",headers);
  assert.equal(response.status,200);assert.deepEqual((await response.json()).data.profiles,[]);
  assert.equal((await get("/api/plan-preview",headers,{mode:"exit"})).status,200);
  if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/scenario-access.json",JSON.stringify(proof,null,2));
});


test("Stage 07 one-course use, owner-only profile copies, invalid inputs, removed programme and outage recovery",async()=>{
  const headers={[emailHeader]:"scenario-product-plus@example.test"},other={[emailHeader]:"scenario-product-pro@example.test"};
  assert.equal((await get("/api/v1/me/profiles",headers,{subjects,label:"My original results",grade:"12",examStage:"Trial"})).status,201);
  const original=()=>sqlite.prepare("SELECT * FROM academic_profiles ORDER BY id").all();
  const before=original();
  const profiles=await get("/api/v1/scenarios/marks?profiles=1",headers);
  assert.equal(profiles.status,200);
  assert.deepEqual((await profiles.json()).data.profiles.map(p=>p.label),["My original results"]);
  assert.deepEqual((await (await get("/api/v1/scenarios/marks?profiles=1",other)).json()).data.profiles,[]);
  const list=(await (await get("/api/v1/scenarios/marks",headers)).json()).data.selected;
  const id=list[0].offering.id;
  const single=await get("/api/v1/scenarios/marks?offer="+encodeURIComponent(id),headers);
  assert.equal(single.status,200);assert.equal((await single.json()).data.selected.length,1);
  for(const query of ["mark=99","owner=other","offer="+id+"&offer="+id,"profiles=1&mark=99"])
    assert.equal((await get("/api/v1/scenarios/marks?"+query,headers)).status,422,query);
  sqlite.prepare("UPDATE content_records SET is_active='false' WHERE id=?").run(id);
  try{assert.equal((await get("/api/v1/scenarios/marks?offer="+id,headers)).status,409);}
  finally{sqlite.prepare("UPDATE content_records SET is_active='true' WHERE id=?").run(id);}
  const prepare=db.prepare;
  try{
    db.prepare=(sql,...args)=>{if(sql.includes("FROM subscription_events WHERE"))throw Error("Synthetic access outage");return prepare(sql,...args);};
    for(const kind of ["marks","routes","plans"])assert.equal((await get("/api/v1/scenarios/"+kind,headers)).status,503);
    const product=await page("/product",headers);
    for(const id of ["subject_scenarios","pathway_alternatives","planning_scenarios"])assert.equal(result(product,id),"retry");
    assert.equal(result(product,"aps_calculator"),"open");
  }finally{db.prepare=prepare;}
  assert.equal((await get("/api/v1/scenarios/marks",headers)).status,200);
  assert.deepEqual(original(),before);
});

test("Stage 07 older saved release holds and comparison outage do not unlock or couple scenario tools",async()=>{
  const headers={[emailHeader]:"scenario-product-ultra@example.test"};
  const rules=structuredClone(load("lib/access/policy.ts").registry.rules);
  const insert=sqlite.prepare("INSERT INTO plan_revisions(token,action,base,actor,reason,created_at,policy) VALUES(?,'publish',0,'staff','Stage 07 synthetic','now',?)");
  try{
    for(const id of ["subject_scenarios","pathway_alternatives","planning_scenarios"])rules[id].status="planned";
    insert.run("stage07-held",JSON.stringify(rules));
    for(const kind of ["marks","routes","plans"]){const r=await get("/api/v1/scenarios/"+kind,headers);assert.equal(r.status,403);assert.equal((await r.json()).error.code,"PLANNED");}
    rules.subject_scenarios.status="available";rules.planning_scenarios.status="available";rules.pathway_alternatives.status="unavailable";
    rules.course_comparison.status="unavailable";rules.comparison_pack.unassigned=true;
    insert.run("stage07-independent",JSON.stringify(rules));
    assert.equal((await get("/api/v1/scenarios/marks",headers)).status,200);
    assert.equal((await get("/api/v1/scenarios/plans",headers)).status,200);
    assert.equal((await get("/api/v1/scenarios/routes",headers)).status,403);
    const product=await page("/product",headers);
    assert.equal(result(product,"subject_scenarios"),"open");assert.equal(result(product,"planning_scenarios"),"open");
    assert.equal(result(product,"pathway_alternatives"),"retry");assert.equal(result(product,"course_comparison"),"retry");
  }finally{sqlite.exec("DELETE FROM plan_revisions WHERE token LIKE 'stage07-%'");}
});
