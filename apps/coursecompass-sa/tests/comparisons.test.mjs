import test from "node:test";
import assert from "node:assert/strict";
import {writeFileSync,readFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {env} from "./cloudflare-workers-mock.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";
const {db,sqlite,load}=catalogueFixture();
env.DB=db;
const worker=(await import("../dist/server/index.js")).default;
const nwu="cc-nwu-potchefstroom-chemical-contact-2027",wits="cc-wits-chemical-contact-2027";
const offerIds=[nwu,wits,"cc-up-chemical-contact-2027","cc-up-prinshof-nursing-2027"];
const urlFor=(kind,ids=[nwu,wits])=>"/api/v1/compare/"+kind+"?"+new URLSearchParams(ids.map(id=>["offer",id]));
const {comparisonFit,verdict,scopeIssue,selectIds}=load("lib/catalogue/comparison.ts");
const subjects=["home-language","first-additional-language","mathematics","life-orientation","physical-sciences","geography","information-technology"]
  .map((subjectId,i)=>({subjectId,mark:[60,60,70,90,70,70,70][i],subjectName:["English Home Language","Setswana First Additional Language"][i]}));
const marks={subjects,qualificationSystem:"NSC",bachelorsEntry:true};
const email="oai-authenticated-user-email",origin="http://localhost";
const request=(path,headers={},body)=>worker.fetch(new Request(origin+path,body===undefined?{headers}:
  {method:"POST",headers:{...headers,origin,"Content-Type":"application/json"},body:JSON.stringify(body)}),
  {ASSETS:{fetch:async()=>new Response("missing",{status:404})}},{waitUntil(){},passThroughOnException(){}});
async function page(path,h){
  const r=await request(path,h);
  assert.equal(r.status,200,path);
  return parseHTML(await r.text()).document.querySelector("main");
}
async function identity(mode){
  if(mode==="guest")return {};
  const h={[email]:mode+"-stage6@example.test"};
  const id=(await (await request("/api/v1/me",h)).json()).data.user.id;
  if(["plus","pro","ultra"].includes(mode))sqlite.prepare("INSERT OR IGNORE INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,?,'active','2026-12-13','stage6')").run(mode,id,mode);
  if(mode==="expired"||mode==="single"||mode==="intake"){
    sqlite.prepare("INSERT OR IGNORE INTO feature_grants(id,owner_id,feature,plan,expires_at,source) VALUES(?,?,?,?,?,'stage6')")
      .run(mode,id,mode==="single"?"course_comparison":mode==="intake"?"intake_comparison":null,mode==="expired"?"plus":null,mode==="expired"?"2020-01-01":null);
  }
  return h;
}
const proof=[];
async function journey(h,mode){
  const product=await page("/product?goal=study&q=course+comparison",h);
  for(const [kind,feature] of [["courses","course_comparison"],["intakes","intake_comparison"]]){
    const allowed=["plus","pro","ultra","inspection"].includes(mode)||(kind==="courses"?mode==="single":mode==="intake");
    const card=product.querySelector('[data-tool="'+feature+'"]');
    assert.match(card.textContent,/Fictional example/);assert.match(card.textContent,/Check one course free/);
    const click=card.querySelector(".tf-open")?.getAttribute("href");
    assert.equal(click,allowed?"/compare/"+kind:undefined);
    const rendered=await page(click??"/compare/"+kind,h);
    assert.equal(!!rendered.querySelector('[data-comparison="'+kind+'"]'),allowed);
    if(allowed)assert.match(rendered.textContent,/Choose a reference course/);
    else assert.equal(rendered.querySelector(".cp-options"),null);
    const api=await request(urlFor(kind),h);
    assert.match(api.headers.get("cache-control"),/private, no-store/);
    assert.equal(api.status,allowed?200:mode==="guest"?401:403,kind+" "+mode);
    if(allowed){
      const data=(await api.json()).data;
      assert.deepEqual(data.selected.map(r=>r.offering.id),[nwu,wits]);
      assert.ok(data.selected.every(row=>!row.hold));
      assert.ok(!JSON.stringify(data).includes("subjects_json"));
    }
    proof.push({mode,feature,action:card.dataset.action,page:rendered.querySelector(".cp").dataset.decision,api:api.status,result:"PASS"});
  }
}
for(const mode of ["guest","free","plus","pro","ultra","expired","single","intake"])test("Stage 06 · "+mode+" · Product, both direct routes and separate server checks",async()=>{
  const h=await identity(mode);
  await journey(h,mode);
  const detail=await page("/courses/"+nwu,h);
  assert.ok(detail.querySelector("#check-my-fit"));
  assert.equal(!!detail.querySelector(".cp-add"),!["guest","free","expired"].includes(mode));
  assert.equal((await request("/api/v1/compare/courses?profiles=1",h)).status,
    ["plus","pro","ultra","single"].includes(mode)?200:mode==="guest"?401:403);
});
test("Stage 06 · actual read-only inspection cannot use staff marks or save",async()=>{
  const admin=await identity("staff");
  sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(admin[email]);
  await request("/api/v1/me/profiles",admin,{subjects,label:"Staff profile",grade:"12",examStage:"Trial"});
  const res=await request("/api/plan-preview",admin,{mode:"inspection"});
  assert.equal(res.status,200);
  const h={...admin,cookie:res.headers.get("set-cookie").split(";")[0]};
  await journey(h,"inspection");
  assert.deepEqual((await (await request("/api/v1/compare/courses?profiles=1",h)).json()).data.profiles,[]);
  assert.equal((await request("/api/v1/me/profiles",h,{subjects})).status,403);
  if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/comparison-access.json",JSON.stringify(proof,null,2));
});
test("Stage 06 · equality at 34 and 42, 69% gap, missing results, LO, mismatched academic scope and untouched profile",async()=>{
  const h=await identity("plus");
  const save=await request("/api/v1/me/profiles",h,{subjects,label:"Trial profile",grade:"12",examStage:"Trial"});
  assert.equal(save.status,201);
  const stored=()=>sqlite.prepare("SELECT * FROM academic_profiles ORDER BY id").all();
  const before=stored();
  const profiles=(await (await request("/api/v1/compare/courses?profiles=1",h)).json()).data.profiles;
  assert.deepEqual(profiles.map(p=>p.label),["Trial profile"]);
  const [a,b]=(await (await request(urlFor("courses"),h)).json()).data.selected;
  const run=(row,changes={})=>comparisonFit(row,{...marks,subjects:profiles[0].subjects,...changes});
  const results=[run(a),run(b)];
  assert.deepEqual(results.map(r=>r.score),[34,42]);
  assert.deepEqual(results.map(verdict),["Meets recorded minimums","Meets recorded minimums"]);
  assert.deepEqual(results.map(r=>r.breakdown.filter(b=>b.included).map(b=>b.points)),[[5,5,6,6,6,6],[7,5,8,4,6,6,6]]);
  const lower=subjects.map(s=>s.subjectId==="mathematics"?{...s,mark:69}:s.subjectId==="geography"?{...s,mark:80}:s);
  assert.equal(run(a,{subjects:lower}).score,34);
  assert.equal(verdict(run(a,{subjects:lower})),"Below a recorded minimum");
  assert.match(run(a,{subjects:lower}).requirementsNotMet.join(),/69%.*70%/);
  assert.equal(verdict(run(b,{subjects:lower})),"Meets recorded minimums");
  assert.equal(verdict(run(a,{subjects:subjects.filter(s=>s.subjectId!=="physical-sciences")})),"Needs confirmation");
  const noLO=subjects.filter(s=>s.subjectId!=="life-orientation");
  assert.equal(verdict(run(a,{subjects:noLO})),"Meets recorded minimums");
  assert.equal(verdict(run(b,{subjects:noLO})),"Needs confirmation");
  assert.equal(verdict(run(a,{qualificationSystem:"Other"})),"Needs confirmation");
  for(const patch of [{intakeYear:2028},{studyField:"health-sciences"},{campus:"Different campus"},{qualificationType:"diploma"},{institutionId:"up"}]){
    const other={...a.offering,...patch};
    const hold=scopeIssue(other,a.offering);
    assert.ok(hold);assert.equal(run({offering:other,hold}),null);
  }
  assert.deepEqual(stored(),before);
  if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/thresholds.json",JSON.stringify({unchanged:true,scores:results.map(r=>({method:r.scoreName,score:r.score,breakdown:r.breakdown,decision:verdict(r)})),gap:run(a,{subjects:lower}).requirementsNotMet},null,2));
});
test("Stage 06 · two to four distinct choices, replacement, archived intake, outage, recovery and unsupported trades",async()=>{
  const h=await identity("pro");
  assert.deepEqual(selectIds(offerIds,"extra"),offerIds);
  assert.deepEqual(selectIds(offerIds,"extra",wits),[nwu,"extra",...offerIds.slice(2)]);
  assert.deepEqual(selectIds([nwu,wits],nwu),[wits]);
  for(const kind of ["courses","intakes"]){
    for(const ids of [[],[nwu],[wits,wits],[...offerIds,"extra"]])assert.equal((await request(urlFor(kind,ids),h)).status,422);
    assert.equal((await request(urlFor(kind,offerIds),h)).status,200);
    assert.equal((await request(urlFor(kind)+"&mark=99",h)).status,422);
    assert.equal((await request(urlFor(kind,[nwu,"unpublished"]),h)).status,409);
  }
  const rows=await load("lib/catalogue/server.ts").getPublishedOfferings();
  const trade=rows.find(o=>o.requirements.ruleId===null);
  const list=(await (await request(urlFor("courses",[trade.id,wits]),h)).json()).data.selected;
  assert.equal(comparisonFit(list[0],marks),null);assert.equal(verdict(null),"Needs confirmation");
  sqlite.prepare("UPDATE content_records SET is_active='false' WHERE id=?").run(wits);
  assert.equal((await request(urlFor("courses"),h)).status,409);
  sqlite.prepare("UPDATE content_records SET is_active='true' WHERE id=?").run(wits);
  const original=db.prepare;
  try{
    db.prepare=(sql,...args)=>{if(sql.includes("FROM subscription_events WHERE"))throw Error("Test outage");return original(sql,...args);};
    assert.equal((await request(urlFor("courses"),h)).status,503);
    assert.equal((await request(urlFor("intakes"),h)).status,503);
  }finally{db.prepare=original;}
  assert.equal((await request(urlFor("courses"),h)).status,200);
  assert.equal((await request(urlFor("intakes"),h)).status,200);
});
test("Stage 06 · reduced motion and keyboard fallbacks",()=>{
  const css=readFileSync("app/compare/compare.css","utf8");
  assert.match(css,/prefers-reduced-motion:reduce.*transition:none!important/);
  assert.match(css,/focus-visible/);
  assert.match(css,/position:sticky/);
  assert.match(css,/max-width:47rem/);
});
test("Stage 06 · mixed-year API read never carries a 2027 rule into a different intake",async()=>{
  const h=await identity("plus");
  const original=sqlite.prepare("SELECT payload_json FROM content_records WHERE id=?").get(wits).payload_json;
  const update=sqlite.prepare("UPDATE content_records SET payload_json=? WHERE id=?");
  try{
    const other={...JSON.parse(original),intakeYear:2028};
    update.run(JSON.stringify(other),wits);
    for(const kind of ["courses","intakes"]){
      const r=await request(urlFor(kind),h);
      assert.equal(r.status,200);
      const [a,b]=(await r.json()).data.selected;
      assert.deepEqual([a.offering.intakeYear,b.offering.intakeYear],[2027,2028]);
      assert.equal(verdict(comparisonFit(a,marks)),"Meets recorded minimums");
      assert.equal(verdict(comparisonFit(b,marks)),"Needs confirmation");
      assert.match(b.hold,/exact programme/);
    }
  }finally{update.run(original,wits);}
});
test("Stage 06 · earlier planned snapshots and a single paused comparison stay independently enforced",async()=>{
  const h=await identity("ultra");
  const rules=structuredClone(load("lib/access/policy.ts").registry.rules);
  const insert=sqlite.prepare("INSERT INTO plan_revisions(token,action,base,actor,reason,created_at,policy) VALUES(?,'publish',0,'staff','Stage 06 test','now',?)");
  try{
    rules.course_comparison.status="planned";rules.intake_comparison.status="planned";rules.comparison_pack.status="planned";
    insert.run("stage06-held",JSON.stringify(rules));
    for(const kind of ["courses","intakes"]){
      const r=await request(urlFor(kind),h);
      assert.equal(r.status,403);assert.equal((await r.json()).error.code,"PLANNED");
    }
    rules.course_comparison.status="available";rules.intake_comparison.status="unavailable";
    insert.run("stage06-paused",JSON.stringify(rules));
    assert.equal((await request(urlFor("courses"),h)).status,200);
    assert.equal((await request(urlFor("intakes"),h)).status,403);
    const product=await page("/product",h);
    assert.equal(product.querySelector('[data-tool="course_comparison"]').dataset.action,"open");
    assert.equal(product.querySelector('[data-tool="intake_comparison"]').dataset.action,"retry");
  }finally{sqlite.exec("DELETE FROM plan_revisions WHERE token LIKE 'stage06-%'");}
});
