import test from "node:test";
import assert from "node:assert/strict";
import {parseHTML} from "linkedom";
import {writeFileSync,readFileSync} from "node:fs";
import {call,read,user,pair,permission,site,me,sqlite,uid} from "./assistance-fixture.mjs";
const rows=[],write=(name,data)=>{if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/"+name,JSON.stringify(data,null,2));};
async function page(path,h){
 const r=await call(path,h);
 assert.equal(r.status,200,path);
 return parseHTML(await r.text()).document.querySelector("main");
}
function guard(r){
 assert.match(r.headers.get("cache-control"),/private.*no-store/);assert.match(r.headers.get("x-robots-tag"),/noindex/);
 assert.equal(r.headers.get("referrer-policy"),"no-referrer");
}
const modes=["guest","free","plus","pro","ultra","paired-only","mobile-only","both","expired","inspection"];
for(const mode of modes)test("Stage 13 · Products and direct companion operations · "+mode,async()=>{
 let h=await user(mode,["plus","pro","ultra"].includes(mode)?mode:"free");
 const sim=mode==="inspection",guest=mode==="guest";
 if(sim){
  sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE id=?").run(uid(h));
  const entry=await call("/api/plan-preview",h,{mode:"inspection"});
  h={...h,cookie:entry.headers.get("set-cookie").split(";")[0]};
 }
 if(["paired-only","both","expired"].includes(mode))sqlite.prepare("INSERT INTO feature_grants(id,owner_id,feature,source,expires_at) VALUES(?,?,'paired_application_companion','test',?)").run(mode,uid(h),mode==="expired"?"2001-01-01":null);
 if(["mobile-only","both"].includes(mode))sqlite.prepare("INSERT INTO feature_grants(id,owner_id,feature,source) VALUES(?,?,'mobile_application_companion','test')").run(mode+"m",uid(h));
 const doc=await page("/product?q=assistance",h);
 const card=id=>doc.querySelector('[data-tool="'+id+'"]');
 assert.ok(doc.querySelector('a[href="/product/devices"]'));
 const devices=await page("/product/devices",h);assert.match(devices.textContent,/phone browsers unverified/);
 assert.match(devices.textContent,/Guided only/);
 const practice=card("practice_application").querySelector("a.tf-open").getAttribute("href");
 const form=await page(practice,h);
 assert.ok(form.querySelector("form[data-cc-simulation=cc-simulation-course-v1]"));
 assert.ok((await page("/applications/simulation?kind=funding",h)).querySelector("form[data-cc-simulation=cc-simulation-funding-v1]"));
 rows.push({mode,tool:"Free fictional practice",path:practice,action:"open",http:200,result:"PASS"});
 for(const mobile of [false,true]){
   const id=mobile?"mobile_application_companion":"paired_application_companion";
   const allowed=sim||["ultra","both"].includes(mode)||(!mobile&&mode==="paired-only");
   const el=card(id),path="/applications/assistant?view="+(mobile?"mobile":"pair");
   assert.equal(el.dataset.action,allowed?"open":"locked");
   const action=el.querySelector("a.tf-open")?.getAttribute("href");
   assert.equal(action,allowed?path:undefined);
   const r=await call(action??path,h);guard(r);
   if(guest){
     assert.equal(r.status,307);
     assert.equal(new URL(r.headers.get("location"),site).searchParams.get("return_to"),path);
   }else{
     assert.equal(r.status,200);const doc=parseHTML(await r.text()).document;
     assert.equal(doc.querySelector(".cc-lab").dataset.decision,el.dataset.decision);
     if(sim)assert.match(doc.querySelector(".cc-lab").textContent,/Read-only inspection/);
   }
   const op=pair(mobile),expected=guest?401:sim||!allowed?403:200;
   const result=await read(await call(me,h,op),expected);
   if(expected===200){
     assert.equal(result.paired,true);assert.equal(result.transferred,false);
     const {issue}=await permission(h,op,mobile?"funding":"course");
     const handoff=await issue();guard(handoff);
     const d=await read(handoff);assert.deepEqual(d.values,{givenNames:"Demo"});assert.equal(d.submittedToProvider,false);
     await read(await issue(),403);
   }
   rows.push({mode,tool:id,path,action:el.dataset.action,http:expected,transfer:expected===200?"One selected test field":"No write",result:"PASS"});
 }
 assert.equal(card("portal_assisted_fill").dataset.action,"planned");assert.ok(!card("portal_assisted_fill").querySelector("a,button"));
 assert.equal((await call("/api/v1/me/features/portal_assisted_fill",h)).status,403);
 rows.push({mode,tool:"Real provider",action:"planned",http:403,result:"PASS"});
 if(sim)write("assistance-access.json",rows);
});
for(const mobile of [false,true])test("Stage 13 · refusal, wrong target, cancellation, stale permissions and expiry · "+(mobile?"mobile":"extension"),async t=>{
 t.mock.timers.enable({apis:["Date"],now:Date.parse("2026-12-13T08:00:00Z")});
 const h=await user("limits-"+mobile,"ultra"),p=pair(mobile);
 await read(await call(me,h,{...p,consent:false}),422);
 assert.equal((await read(await call(me,h))).devices.length,0);
 const session=await read(await call(me,h,p));
 assert.equal(Date.parse(session.expiresAt)-Date.now(),600000);
 await read(await call(me,h,p),409);
 const first=await permission(h,p);
 assert.equal(Date.parse(first.g.expiresAt)-Date.now(),300000);
 for(const x of [{url:"https://unrelated.invalid/"},{url:first.b.url+"#changed"},{fingerprint:"cc-simulation-funding-v1"},{consent:false},{keys:["contactEmail"]},{keys:[]},{keys:["givenNames","givenNames"]}]){
   const r=await first.issue(x);assert.equal(r.status,403);assert.doesNotMatch(await r.text(),/Demo|Learner|example.test/);
 }
 if(mobile)await read(await first.issue({},await user("other")),403);
 await read(await call(me,h,{...first.body,sharingConsent:false}),422);
 await read(await call(me,h,{...first.body,simulation:"external"}),422);
 await read(await call(me,h,{action:"revoke",kind:"permission",id:first.g.id}));
 await read(await first.issue(),403);
 const stale=await permission(h,p),second=await permission(h,p);
 await read(await stale.issue(),403);
 t.mock.timers.tick(300001);
 for(let i=0;i<2;i++)await read(await second.issue(),403);
 const short=await permission(h,p);
 assert.equal(short.g.expiresAt,session.expiresAt);
 t.mock.timers.tick(300000);
 await read(await short.issue(),403);await read(await call(me,h,short.body),409);
 const other=pair(mobile);await read(await call(me,h,other));
 const last=await permission(h,other);
 await read(await call(me,h,{action:"revoke",kind:"device",id:other.deviceId}));
 await read(await last.issue(),403);
 const renewed=pair(mobile);await read(await call(me,h,renewed));
 const old=await permission(h,renewed);
 sqlite.prepare("UPDATE companion_grants SET consent_version='obsolete' WHERE id=?").run(old.g.id);
 await read(await old.issue(),403);
 const changed=await permission(h,renewed);
 sqlite.prepare("UPDATE companion_plans SET channel='simulation-funding' WHERE id=?").run(changed.plan.id);
 await read(await changed.issue(),403);
});
test("Stage 13 · recoverable outage, manual fallback, focus and motion rules",async()=>{
 const h=await user("offline","ultra");
 sqlite.exec("SAVEPOINT broken;ALTER TABLE companion_devices RENAME TO missing_devices");
 await read(await call(me,h),503);
 sqlite.exec("ROLLBACK TO broken; RELEASE broken");
 const list=await read(await call(me,h));assert.deepEqual(list.devices,[]);
 const css=readFileSync("app/applications/assistant/practice.css","utf8");
 assert.match(css,/:focus-visible/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/@media\(max-width:700px\)/);
 const pageBody=await page("/applications/assistant?view=mobile",h);
 assert.ok(pageBody.querySelector('a[href="/applications/simulation?kind=course"]'));
});
