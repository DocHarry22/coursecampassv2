import test from "node:test";
import assert from "node:assert/strict";
import {writeFileSync,readFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {env} from "./cloudflare-workers-mock.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";
const {db,sqlite}=catalogueFixture();
// Use a nested savepoint to emulate a D1 batch within each test transaction.
db.batch=async statements=>{
 sqlite.exec("SAVEPOINT batch");
 try{const r=statements.map(s=>s.execute());sqlite.exec("RELEASE batch");return r;}
 catch(e){sqlite.exec("ROLLBACK TO batch; RELEASE batch");throw e;}
};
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
const write=(file,d)=>{if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/"+file,JSON.stringify(d,null,2));};
async function user(name,plan="free"){
 if(name==="guest")return {};
 const h={[email]:name+"-twelve@example.test"};
 const id=(await(await request("/api/v1/me",h)).json()).data.user.id;
 if(plan!=="free")sqlite.prepare("INSERT OR IGNORE INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,?,'active','2026-12-13','twelve')").run(name,id,plan);
 return h;
}
env.COURSECOMPASS_PROFILE_KEY=Buffer.alloc(32,7).toString("base64");
const profile={givenNames:"Synthetic",surname:"Tester",dateOfBirth:"1998-04-12",ageGroup:"adult",citizenship:"South African",identityType:"provide_at_source",contactEmail:"never-export@example.test",mobile:"+27820000000",addressLine:"Private Street",city:"Test town",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",previousStudy:"none",consentToStore:true};
async function save(h,p=profile,complete=true){
 const r=await worker.fetch(new Request(origin+"/api/v1/me/application-profile",{method:"PUT",headers:{...h,origin,"Content-Type":"application/json"},body:JSON.stringify({profile:p,complete})}),{ASSETS:{}},{waitUntil(){}});
 assert.equal(r.status,200);
}
const api=s=>"/api/v1/me/sharing/"+s,plans="/api/v1/me/planning-scenarios";
const nwu="cc-nwu-potchefstroom-chemical-contact-2027",wits="cc-wits-chemical-contact-2027";
const original={name:"SECRET PLAN NAME",kind:"backup",offeringIds:[nwu,wits],baseline:{subjects:[{subjectId:"mathematics",mark:79}]}};
const ledger=[],proof={};
const call=(path,h,method,body)=>worker.fetch(new Request(origin+path,{method,headers:{...h,origin,"Content-Type":"application/json"},body:JSON.stringify(body)}),
  {ASSETS:{fetch:async()=>new Response("missing",{status:404})}},{waitUntil(){},passThroughOnException(){}});
function scoped(t){
 t.mock.timers.enable({apis:["Date"],now:Date.parse("2026-12-13T08:30:00Z")});
 sqlite.exec("SAVEPOINT sharing");t.after(()=>sqlite.exec("ROLLBACK TO sharing; RELEASE sharing"));
}
async function read(r,code=200){
 const body=await r.json();assert.equal(r.status,code,JSON.stringify(body.error));return body.data;
}
async function state(s,h){return read(await request(api(s),h));}
const send=async(s,h,b,status=200)=>read(await request(api(s),h,b),status);
const code=async h=>(await send("review",h,{action:"code",consent:true,account:(await state("review",h)).account},201)).code;
const uid=h=>sqlite.prepare("SELECT id FROM user_accounts WHERE email=?").get(h[email]).id;
function checkHeaders(response){
 const result=Object.fromEntries(["cache-control","x-robots-tag","referrer-policy"].map(k=>[k,response.headers.get(k)]));
 assert.match(result["cache-control"],/private.*no-store/);assert.match(result["x-robots-tag"],/noindex.*nofollow/);
 assert.equal(result["referrer-policy"],"no-referrer");
 return result;
}
async function journey(mode,h){
 const auth=mode!=="guest",eligible=["ultra","grant","inspection"].includes(mode);
 const doc=await page("/product?q=sharing",h);
 assert.match(doc.textContent,/River College/);
 const share=doc.querySelector("[data-tool=shared_study_plan]"),control=doc.querySelector("[data-tool=account_data_controls]");
 assert.ok(share&&control);
 assert.match(share.textContent,/1-hour, 24-hour or 7-day expiry/);
 assert.ok(doc.querySelector('.tf-sharing a[href="/sharing/review"]'));
 if(auth)assert.ok(doc.querySelector('.tf-sharing a[href="/dashboard?view=saved"]'));
 assert.equal(share.dataset.action,eligible?"open":"locked");
 assert.equal(control.dataset.action,auth?"open":"signin");
 const link=share.querySelector("a.tf-open")?.getAttribute("href");
 assert.equal(link,eligible?"/sharing/create":undefined);
 assert.match(control.querySelector("a.tf-open").getAttribute("href"),auth?/^\/account\/plan#privacy$/:/signin-with-chatgpt/);
 if(auth){
  const plan=await page("/account/plan",h);
  for(const path of ["/sharing/manage","/sharing/review","/api/v1/me/export"])assert.ok(plan.querySelector('#privacy a[href="'+path+'"]'));
  if(mode!=="inspection")assert.equal((await request("/api/v1/me/export",h)).status,200);
 }
 for(const screen of ["create","manage","review"]){
  const path=screen==="create"&&link?link:"/sharing/"+screen;
  const res=await request(path,h);checkHeaders(res);assert.equal(res.status,200);
  const body=await res.text(),section=parseHTML(body).document.querySelector(".sr-page");
  assert.ok(section,path);assert.doesNotMatch(body,/SECRET PLAN NAME|analytics\.js|googletagmanager/);
  const response=await request(api(screen),h),status=!auth?401:screen==="create"&&!eligible?403:200;
  checkHeaders(response);assert.equal(response.status,status,mode+screen);
  const json=await response.json();
  if(mode==="inspection"){
   assert.deepEqual(json.data,{simulation:true});assert.match(section.textContent,/Fictional recipient view/);
   assert.equal((await request(api(screen),h,{action:"code"})).status,403);
  }else if(status!==200)assert.equal((await request(api(screen),h,{action:"preview"})).status,status);
  else if(screen==="create")assert.deepEqual(json.data.plans,[]);
  else if(screen==="review"){
    const result=await send(screen,h,{action:"code",account:json.data.account,consent:true},201);
    assert.ok(result.code);await send(screen,h,{action:"cancel",account:json.data.account});
  }else assert.deepEqual(json.data.owned,[]);
  ledger.push({mode,screen,route:path,decision:section.dataset.decision,api:status,result:"PASS"});
 }
}
for(const mode of ["guest","free","plus","pro","ultra","expired","grant","inspection"])test("Stage 12 · Products, sharing, privacy and direct actions · "+mode,async t=>{
 scoped(t);let h=await user(mode,["plus","pro","ultra"].includes(mode)?mode:"free");
 if(mode==="expired"||mode==="grant")sqlite.prepare("INSERT INTO feature_grants(id,owner_id,feature,source,expires_at) VALUES(?,?,'shared_study_plan','test',?)")
   .run(mode,uid(h),mode==="expired"?"2001-01-01":null);
 if(mode==="inspection"){
   sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE id=?").run(uid(h));
   const r=await request("/api/plan-preview",h,{mode:"inspection"});
   h={...h,cookie:r.headers.get("set-cookie").split(";")[0]};
 }
 await journey(mode,h);
 if(mode==="inspection")write("sharing-access.json",ledger);
});
test("Stage 12 · first private visit initialises a signed-in recipient without creating accounts on refresh",async t=>{
 scoped(t);
 const h={[email]:"first-review@example.test"};
 await page("/product?q=sharing",h);
 assert.equal((await request(api("review"),h)).status,401);
 await page("/sharing/review",h);
 assert.match(await code(h),/^[a-f0-9]{32}$/);
});
async function setup(t,withProfile=true){
 scoped(t);
 const owner=await user("owner","ultra"),reader=await user("reader"),stranger=await user("stranger","ultra");
 if(withProfile)await save(owner);
 const plan=(await read(await request(plans,owner,original),201)).plan;
 const d=await state("create",owner);
 const selection={account:d.account,planId:plan.id,revision:1,choices:[nwu],fields:["intake"],hours:1};
 const preview=await send("create",owner,{action:"preview",...selection});
 const approve={...selection,action:"approve",consent:true,proof:preview.proof,code:await code(reader)};
 return {owner,reader,stranger,plan,selection,preview,approve};
}
async function shared(t){
 const f=await setup(t);await send("create",f.owner,f.approve,201);
 const [item]=(await state("manage",f.owner)).owned;
 assert.equal(item.state,"Active");return {...f,item};
}
const absent=async h=>assert.deepEqual((await state("review",h)).received,[]);
test("Stage 12 · selected fields, fixed snapshot, unrelated accounts, export and read-only access",async t=>{
 const {owner,reader,stranger,plan,preview,approve,item}=await shared(t);
 const snapshot=preview.snapshot;
 assert.equal(snapshot.courses.length,1);
 assert.deepEqual(Object.keys(snapshot.courses[0]).sort(),["course","institution","intake"]);
 const r=await request(api("review"),reader);proof.headers=checkHeaders(r);
 const d=await read(r);
 assert.equal(d.received.length,1);assert.deepEqual(d.received[0].snapshot,snapshot);
 assert.doesNotMatch(JSON.stringify(d),/SECRET|owner|@|surname|profile|reference|identity|household|notes|document|baseline|marks|Witwatersrand|campus|source|purpose|planId/i);
 assert.equal(JSON.stringify(d).includes(approve.code),false);
 proof.recipient=d.received.map(({snapshot,createdAt,expiresAt})=>({snapshot,createdAt,expiresAt}));
 await absent(stranger);await absent(owner);
 const manage=await state("manage",stranger);assert.deepEqual(manage.owned,[]);
 await send("manage",stranger,{action:"revoke",account:manage.account,id:item.id},404);
 await send("review",reader,{action:"revoke",account:d.account,id:item.id},422);
 const duplicate=await request(api("create"),owner,approve);assert.equal(duplicate.status,409);
 assert.equal((await request(api("review")+"?id="+item.id,stranger)).status,200);
 assert.deepEqual((await read(await request(api("review")+"?id="+item.id,stranger))).received,[]);
 for(const method of ["PUT","PATCH","DELETE"])assert.ok([404,405].includes((await call(api("review"),reader,method,{id:item.id})).status));
 const before=await read(await request(plans,owner));assert.equal(before.plans[0].baseline.subjects[0].mark,79);
 const out=await (await request("/api/v1/me/export",owner)).json();
 assert.equal(out.planningScenarios[0].name,original.name);
 assert.deepEqual(out.studyShares[0].snapshot,snapshot);
 assert.ok(!JSON.stringify(out).includes(approve.code));
 const other=await(await request("/api/v1/me/export",reader)).json();
 assert.deepEqual(other.studyShares,[]);assert.equal(JSON.stringify(other).includes(snapshot.courses[0].course),false);
 await read(await call(plans,owner,"PUT",{...original,id:plan.id,expectedRevision:1,offeringIds:[wits],kind:"preferred"}));
 assert.deepEqual((await state("review",reader)).received[0].snapshot,snapshot);
 await send("create",owner,{...approve,code:await code(reader)},409);
 proof.readOnly=true;proof.fixedAfterEdit=true;proof.ownerExport=true;proof.recipientExportExcludesOwner=true;
 write("recipient-checks.json",proof);
});
test("Stage 12 · private preview without consent, age uncertainty, under-18 profile and changed consent",async t=>{
 const {owner,reader,selection,approve,preview}=await setup(t,false);
 assert.equal(preview.proof,null);assert.equal((await state("create",owner)).allowed,false);
 await send("create",owner,{...approve,proof:"a".repeat(64)},409);
 await save(owner,{...profile,ageGroup:"under18",dateOfBirth:"2010-01-01",guardianConsent:true,guardianRelationship:"Parent",guardianContact:"test",guardianName:"Adult"});
 assert.equal((await send("create",owner,{...selection,action:"preview"})).proof,null);
 await save(owner);
 const fresh=await send("create",owner,{...selection,action:"preview"});
 assert.ok(fresh.proof);
 await send("create",owner,{...approve,proof:fresh.proof,consent:false},422);
 sqlite.exec("UPDATE learner_application_profiles SET consent_version='old'");
 await send("create",owner,{...approve,proof:fresh.proof},409);
 await absent(reader);
});
test("Stage 12 · code replacement, expiry, cancellation, cross-account proof and stale approved fields",async t=>{
 const {owner,reader,stranger,selection,approve}=await setup(t);
 const next=await code(reader);
 await send("create",owner,approve,409);
 await send("create",owner,{...approve,code:next,fields:["purpose","sources"]},409);
 await send("create",owner,{...approve,code:next,marks:true},422);
 await send("create",owner,{...approve,code:next,choices:[]},422);
 await send("create",stranger,{...approve,code:next},409);
 await send("create",owner,{...approve,code:await code(owner)},409);
 await send("review",reader,{action:"cancel",account:(await state("review",reader)).account});
 await send("create",owner,{...approve,code:next},409);
 const old=await code(reader);t.mock.timers.tick(900001);
 await send("create",owner,{...approve,code:old},409);
 const requestPreview={...selection,fields:["sources","purpose","campus"],action:"preview"};
 const p=await send("create",owner,requestPreview);
 assert.equal(p.snapshot.purpose,"Backup route");assert.match(p.snapshot.courses[0].source,/^https:\/\//);
 assert.ok(p.snapshot.courses[0].campus);assert.equal(p.snapshot.courses[0].intake,undefined);
 await send("create",owner,{...approve,fields:requestPreview.fields,code:await code(reader),proof:p.proof},201);
 assert.deepEqual((await state("review",reader)).received[0].snapshot,p.snapshot);
});
for(const end of ["expiry","revocation","downgrade","profile","plan","owner","recipient","suspension"])test("Stage 12 · previous reader access ends on "+end,async t=>{
 const {owner,reader,item,plan}=await shared(t);
 const stale=(await state("review",reader)).received[0];
 assert.ok(stale);
 if(end==="expiry")t.mock.timers.tick(3600000);
 if(end==="revocation")await send("manage",owner,{action:"revoke",id:item.id,account:(await state("manage",owner)).account});
 if(end==="downgrade"){
   sqlite.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES('downgrade',?,'free','active','now','fixture')").run(uid(owner));
   assert.equal((await request(api("create"),owner)).status,403);
   const manage=await state("manage",owner);assert.equal(manage.owned[0].state,"Access ended");
   await absent(reader);
   sqlite.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES('restart',?,'ultra','active','now','fixture')").run(uid(owner));
 }
 if(end==="profile")await read(await call("/api/v1/me/application-profile",owner,"DELETE",{confirm:"DELETE PROFILE"}));
 if(end==="suspension")sqlite.prepare("UPDATE user_accounts SET status='suspended' WHERE id=?").run(uid(owner));
 if(end==="plan")await read(await call(plans,owner,"DELETE",{id:plan.id,expectedRevision:1,confirm:"REMOVE PLAN"}));
 if(end==="owner"||end==="recipient")await read(await call("/api/v1/me",end==="owner"?owner:reader,"DELETE",{confirm:"DELETE MY ACCOUNT"}));
 if(end==="recipient"){
   assert.equal((await request(api("review"),reader)).status,401);
   await user("reader");
 }
 await absent(reader);
 if(["owner","recipient","plan","profile"].includes(end))assert.equal(sqlite.prepare("SELECT count(*) n FROM study_shares").get().n,0);
 if(!["owner","plan"].includes(end)){
   assert.equal(sqlite.prepare("SELECT name FROM planning_scenarios WHERE id=?").get(plan.id).name,original.name);
 }
 if(["expiry","revocation"].includes(end))assert.equal((await state("manage",owner)).owned[0].state,end==="expiry"?"Expired":"Revoked");
});
test("Stage 12 · recoverable failure, keyboard focus, visibility guards and reduced motion",async t=>{
 const {reader}=await shared(t);
 sqlite.exec("SAVEPOINT offline;DROP TABLE study_shares");
 const response=await request(api("review"),reader);
 assert.equal(response.status,503);checkHeaders(response);
 assert.doesNotMatch(await response.text(),/SECRET|study_shares|SELECT|@/);
 sqlite.exec("ROLLBACK TO offline;RELEASE offline");
 assert.equal((await state("review",reader)).received.length,1);
 const style=readFileSync("app/sharing/sharing.css","utf8"),client=readFileSync("app/sharing/Sharing.tsx","utf8");
 assert.match(style,/prefers-reduced-motion:reduce/);assert.match(style,/:focus-visible/);
 for(const value of ["pagehide","pageshow","visibilitychange","offline","no-store","expiresAt"])assert.ok(client.includes(value));
 assert.doesNotMatch(client,/localStorage|sessionStorage|sendBeacon|analytics/i);
});
test("Stage 12 · ten-copy limit and explicit revocation on Free after a plan change",async t=>{
 const {owner,reader,approve}=await shared(t);
 for(let i=1;i<10;i++)await send("create",owner,{...approve,code:await code(reader)},201);
 assert.equal((await state("review",reader)).received.length,10);
 const extra={...approve,code:await code(reader)};
 await send("create",owner,extra,409);
 const list=await state("manage",owner);
 assert.equal(list.owned.length,10);
 await send("manage",owner,{action:"revoke",id:list.owned[0].id,account:list.account});
 await send("create",owner,extra,201);
 sqlite.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES('free-again',?,'free','active','now','fixture')").run(uid(owner));
 await absent(reader);
 const current=await state("manage",owner);
 const old=current.owned.find(s=>s.state==="Access ended");
 await send("manage",owner,{action:"revoke",id:old.id,account:current.account});
 assert.equal((await state("manage",owner)).owned.find(s=>s.id===old.id).state,"Revoked");
});
test("Stage 12 · approval binds duration and later profile changes end the old permission",async t=>{
 const {owner,reader,selection,approve}=await setup(t);
 await send("create",owner,{...approve,hours:168},409);
 for(const hours of [24,168]){
   const p=await send("create",owner,{...selection,hours,action:"preview"});
   await send("create",owner,{...approve,code:await code(reader),proof:p.proof,hours},201);
 }
 const d=await state("review",reader);
 assert.deepEqual(d.received.map(r=>(Date.parse(r.expiresAt)-Date.parse(r.createdAt))/3600000).sort((a,b)=>a-b),[24,168]);
 t.mock.timers.tick(5000);
 await save(owner,{...profile,city:"Other test town"});
 await absent(reader);
 assert.ok((await state("manage",owner)).owned.every(x=>x.state==="Access ended"));
 assert.ok((await send("create",owner,{...selection,action:"preview"})).proof);
});
