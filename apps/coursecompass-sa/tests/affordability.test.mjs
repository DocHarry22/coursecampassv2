import test from "node:test";
import assert from "node:assert/strict";
import {writeFileSync,readFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {env} from "./cloudflare-workers-mock.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";
const {db,sqlite,load}=catalogueFixture();
env.DB=db;
const worker=(await import("../dist/server/index.js")).default;
const email="oai-authenticated-user-email",origin="http://localhost";
const request=(path,headers={},body)=>worker.fetch(new Request(origin+path,body===undefined?{headers}:
  {method:"POST",headers:{...headers,origin,"Content-Type":"application/json"},body:JSON.stringify(body)}),
  {ASSETS:{fetch:async()=>new Response("missing",{status:404})}},{waitUntil(){},passThroughOnException(){}});
async function page(path,h){
  const r=await request(path,h);
  assert.equal(r.status,200,path);
  const doc=parseHTML(await r.text()).document;
  return path==="/courses"?doc.body:doc.querySelector("main");
}
const {budget,annual,blank,example,alternative,range}=load("lib/funding/budget.ts");
const views={budget:"funding_gap_estimate",costs:"total_cost_comparison",funding:"funding_comparison",residence:"residence_comparison"};
const path=v=>"/funding/plan"+(v==="budget"?"":"/"+v);
const proof=[],cases=[];
const pilot="cc-nwu-potchefstroom-chemical-contact-2027",aid="cc-funding-nsfas-bursary";
async function identity(mode){
  if(mode==="guest")return {};
  const h={[email]:mode+"-stage8@example.test"};
  const id=(await (await request("/api/v1/me",h)).json()).data.user.id;
  if(["plus","pro","ultra"].includes(mode))sqlite.prepare("INSERT OR IGNORE INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,?,'active','2026-12-13','stage8')").run(mode,id,mode);
  if(mode==="expired"||["costs","residence","funding"].includes(mode))
    sqlite.prepare("INSERT OR IGNORE INTO feature_grants(id,owner_id,feature,plan,expires_at,source) VALUES(?,?,?,?,?,'stage8')")
      .run(mode,id,views[mode]??null,mode==="expired"?"plus":null,mode==="expired"?"2020-01-01":null);
  return h;
}
async function journey(h,mode){
  const doc=await page("/product?goal=funding",h);
  assert.equal(doc.querySelectorAll(".tf-afford").length,1);
  assert.match(doc.querySelector(".tf-afford").textContent,/R50,000 uncovered/);
  const guide=await page("/product/affordability",h);
  const detail=await page("/courses/"+pilot,h);
  const award=await page("/bursaries/"+aid,h);
  const directory=await page("/bursaries",h);
  const courses=await page("/courses",h);
  for(const [kind,id] of Object.entries(views)){
    const allowed=kind==="budget"||["plus","pro","ultra","inspection"].includes(mode)||mode===kind;
    const item=doc.querySelector('[data-tool="'+id+'"]');
    assert.equal(guide.querySelector('[data-feature="'+id+'"]').dataset.decision,item.dataset.decision);
    const click=item.querySelector(".tf-open")?.getAttribute("href");
    assert.equal(click,allowed?path(kind):undefined);
    const screen=await page(click??path(kind),h);
    assert.equal(!!screen.querySelector(".bd-panel .bd-fields"),allowed);
    assert.equal(screen.querySelector(".budget").dataset.decision,item.dataset.decision);
    if(allowed){
      assert.equal(screen.querySelectorAll(".bd-result").length,kind==="budget"?1:2);
      assert.match(screen.textContent,/Enter costs to start/);
    }else assert.ok(screen.querySelector('.budget a[href="/funding/plan"]'));
    const route="/api/v1/funding/budget/"+kind;
    const response=await request(route,h);
    assert.equal(response.status,allowed?200:mode==="guest"?401:403,mode+" "+kind);
    assert.match(response.headers.get("cache-control"),/no-store/);
    const body=await response.json();
    if(allowed){
      assert.equal(body.data.view,kind);
      assert.ok(body.data.courses.some(c=>c.id===pilot)&&body.data.funds.some(f=>f.id===aid));
      assert.equal(body.data.simulation,mode==="inspection");
      assert.deepEqual(body.data.views,Object.keys(views).filter(k=>k==="budget"||k===mode||["plus","pro","ultra","inspection"].includes(mode)));
      assert.doesNotMatch(JSON.stringify(body),/owner_id|stage8@example|academic_profiles|subject_marks/);
    }else assert.ok(!body.data);
    for(const [from,suffix] of [[detail,"?course="+pilot],[award,"?fund="+aid],[directory,""],[courses,""]]){
      assert.equal(!!from.querySelector('.budget-links a[href="'+path(kind)+suffix+'"]'),allowed,mode+" "+id+" "+suffix+" "+(from===courses?"courses":"other"));
    }
    proof.push({mode,id,product:item.dataset.action,decision:item.dataset.decision,route:path(kind),api:response.status,result:"PASS"});
  }
}
for(const mode of ["guest","free","plus","pro","ultra","expired","costs","funding","residence"])test("Stage 08 · "+mode+" · Products, guide, Courses, Funding, direct tools and APIs",async()=>journey(await identity(mode),mode));
test("Stage 08 · separate read-only admin preview",async()=>{
  const admin=await identity("staff");
  sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(admin[email]);
  const res=await request("/api/plan-preview",admin,{mode:"inspection"});
  assert.equal(res.status,200);
  const h={...admin,cookie:res.headers.get("set-cookie").split(";")[0]};
  await journey(h,"inspection");
  assert.equal((await request("/api/v1/me/funding-applications",h,{fundingId:aid})).status,403);
  assert.equal((await request("/api/v1/funding/budget/costs",h,{amount:1})).status,403);
  if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/budget-access.json",JSON.stringify(proof,null,2));
});
test("Stage 08 · matching fee years, source links, public selection and invalid hints",async()=>{
  const h=await identity("plus");
  const doc=await page("/funding/plan/costs?course="+pilot+"&fund="+aid,h);
  assert.match(doc.textContent,/Published estimate R70,344.99/);
  assert.match(doc.textContent,/Estimated for 2027 · R73,862.24 – R77,379.49/);
  assert.match(doc.textContent,/Check funding fit/);
  assert.ok(doc.querySelector('a[href*="programme=cc-nwu-beng-chemical"]'));
  const missing=await page("/funding/plan?course=unlisted&fund=unlisted",h);
  assert.match(missing.textContent,/could not be matched/);
  assert.equal((await request("/api/v1/funding/budget/unknown",h)).status,404);
  const pilotCourse=load("lib/catalogue/pilot.json")[0];
  const o=example();o.course=pilot;o.charges.tuition.amount="";
  const r=budget(o,2027,[pilotCourse],[]);
  assert.equal(range(r.low.shortfallCents,r.high.shortfallCents),"R63,862.24 – R67,379.49");
  assert.ok(budget(o,2028,[pilotCourse],[]).unknown.includes("tuition"));
  o.charges.tuition.amount="60000";
  assert.equal(budget(o,2027,[pilotCourse],[]).low.shortfallCents,5000000);
});
test("Stage 08 · withdrawal of access, catalogue outage and recovery",async()=>{
  const h=await identity("plus"),url="/api/v1/funding/budget/residence";
  const original=db.prepare;
  try{
    db.prepare=(sql,...args)=>{if(sql.includes("FROM subscription_events WHERE"))throw Error("Synthetic outage");return original(sql,...args);};
    assert.equal((await request(url,h)).status,503);
    assert.equal((await request("/api/v1/funding/budget/budget",h)).status,200);
    db.prepare=(sql,...args)=>{if(sql.includes("FROM funding_source_checks"))throw Error("Synthetic outage");return original(sql,...args);};
    assert.equal((await (await request(url,h)).json()).data.funds,null);
    assert.match((await page("/funding/plan",h)).textContent,/Retry listings/);
  }finally{db.prepare=original;}
  assert.ok((await (await request(url,h)).json()).data.funds.length);
  sqlite.prepare("UPDATE feature_grants SET revoked_at='2026-12-12' WHERE id='residence'").run();
  assert.equal((await request(url,await identity("residence"))).status,403);
});
function check(name,modify,cost,confirmed,gap,complete=true){
  const o=example();modify(o);
  const r=budget(o,2027,[],[]);
  assert.deepEqual([r.low.costCents,r.low.confirmedCents,r.low.shortfallCents,r.complete],[cost*100,confirmed*100,gap*100,complete],name);
  cases.push({name,cost,confirmed,gap,complete,unknown:r.unknown,result:"PASS"});
  return r;
}
test("Stage 08 · annual acceptance examples and exclusions in integer cents",()=>{
  check("10 months at R3,000",()=>{},90000,40000,50000);
  check("Tuition-only R80,000",o=>o.awards[0].amount="80000",90000,60000,30000);
  const missing=check("Unknown housing",o=>o.charges.accommodation.amount="",60000,40000,20000,false);
  assert.equal(missing.low.remaining.accommodation,undefined);
  check("Potential",o=>o.awards[0].state="pending",90000,0,90000);
  check("Repayable loan",o=>o.awards[0].state="loan",90000,0,90000);
  check("Duplicate registration",o=>Object.assign(o.charges.registration,{amount:"5000",included:true}),90000,40000,50000);
  check("Duplicate allocation",o=>o.awards.push({...o.awards[0]}),90000,40000,50000,false);
  for(const overlap of ["exclusive","unknown","permitted"]){
    const ok=overlap==="permitted";
    const r=check("Co-funding "+overlap,o=>{
      o.awards[0].overlap="permitted";o.awards.push({...o.awards[0],name:"Other award",overlap});
    },90000,ok?60000:0,ok?30000:90000,ok);
    assert.equal(r.unsafe,!ok);
  }
  check("Residence eligible, no place",o=>o.awards[0].component="accommodation",90000,0,90000,false);
  check("Confirmed place",o=>{o.place="yes";o.awards[0].component="accommodation";},90000,30000,60000);
  for(const months of ["","0","13","1.5"])assert.equal(annual({amount:"1000",monthly:true,months}),null);
  assert.equal(annual({amount:"123,45",monthly:true,months:"10"}),123450);
  for(const amount of ["-1","Infinity","100,125","1e3",""])assert.equal(annual({amount,monthly:false}),null);
  assert.equal(budget(blank(),2027,[],[]).unknown.length,10);
  if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/calculations.json",JSON.stringify(cases,null,2));
});
test("Stage 08 · provider restrictions, cap order, overrides and shared options",()=>{
  const base=example(), other=example();
  const a=base.awards[0];
  a.fund="synthetic";a.name="";a.amount="80000";
  base.place="yes";
  base.awards.push({...a,component:"accommodation"});
  const f={...load("lib/funding/release.json").find(f=>f.id==="cc-funding-dsac"),id:a.fund,institutionIds:[],approvedProgrammeIds:null,coverage:{tuition:"conditional",accommodation:"conditional"},
    limits:[{kind:"overall_cap",year:2027,amountCents:7000000},{kind:"tuition_subcap",year:2027,amountCents:4500000}]};
  function covered(changes){return budget(base,2027,[],[{...f,...changes}]).low.confirmedCents;}
  assert.equal(covered({}),7000000);
  assert.equal(covered({limits:f.limits.slice(1)}),7500000);
  assert.equal(covered({coverage:{tuition:"not_covered"}}),0);
  assert.equal(covered({reviewDue:true}),0);
  assert.equal(covered({limits:[{...f.limits[0],year:null}]}),0);
  assert.equal(covered({sourceChanged:true}),0);
  assert.equal(covered({fundingYear:2026}),0);
  assert.equal(covered({fundingType:"student_loan"}),0);
  assert.equal(covered({institutionIds:["different"]}),0);
  other.charges.tuition.amount="12345";other.charges.accommodation.amount="4000";
  assert.equal(alternative("costs",base,other).charges.tuition.amount,"12345");
  assert.equal(alternative("funding",base,other).charges.accommodation.amount,"3000");
  assert.equal(alternative("residence",base,other).charges.accommodation.amount,"4000");
  assert.equal(alternative("residence",base,other).charges.tuition.amount,"60000");
  assert.equal(other.charges.tuition.amount,"12345");
});
test("Stage 08 · focus and reduced motion",()=>{
  const css=readFileSync("app/funding/plan/budget.css","utf8");
  assert.match(css,/prefers-reduced-motion:reduce.*transition:none!important.*scroll-behavior:auto/);
  assert.match(css,/focus-visible/);
});
