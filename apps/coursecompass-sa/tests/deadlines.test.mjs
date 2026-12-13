import test from "node:test";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {env} from "./cloudflare-workers-mock.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";

const f=catalogueFixture();
const {load,db,sqlite}=f;
const {evidence,reconcile}=load("lib/deadlines/model.ts");
const {board}=load("lib/deadlines/server.ts");
const {filterDates,readDates}=load("lib/deadlines/filters.ts");
const today=new Date("2026-12-13T10:00:00+02:00");
const sample=evidence.parse({id:"example",category:"course",title:"Programme",provider:"Example",applicant:"New",
  campus:"North",source:"https://example.test/official",checked:"2026-12-13",intake:2027,openingDate:"2026-12-10",closingDate:"2026-12-18"});
const at=(patch,instant)=>reconcile([evidence.parse({...sample,...patch})],new Date(instant))[0];

test("Stage 05 · instants, date-only last day, provider timezone, expired intake and rolling",()=>{
  const exact={closesAt:"2026-12-18T16:30:00+02:00"};
  assert.equal(at(exact,"2026-12-18T14:29:59Z").state,"closing");
  assert.equal(at(exact,"2026-12-18T14:30:00Z").state,"closed");
  assert.equal(at({},"2026-12-18T21:59:59Z").state,"closing");
  assert.equal(at({},"2026-12-18T22:00:00Z").state,"closed");
  const utc=at({timezone:"UTC",closesAt:"2026-12-18T23:00:00Z"},"2026-12-18T22:59:59Z");
  assert.equal(utc.event,"2026-12-19");
  assert.equal(utc.state,"closing");
  assert.equal(at({intake:2025,closingDate:null},today).state,"closed");
  assert.equal(at({rolling:true,closingDate:null},today).state,"rolling");
  assert.equal(at({closingDate:null},today).state,"unknown");
  assert.equal(at({openingDate:"2026-12-14"},today).state,"opening");
  assert.equal(at({checked:"2026-09-01"},today).state,"unknown");
  for(const patch of [{closingDate:"2026-02-30"},{closingDate:"2026-12-09"}, {source:"javascript:no"},{timezone:"Bad/Zone"},
    {closesAt:"2026-12-19T01:00:00Z"},{closesAt:"2026-12-18T16:30:00"}])
    assert.equal(evidence.safeParse({...sample,...patch}).success,false);
});

test("Stage 05 · matching evidence collapses, conflicts never win and residence, group, campus and intake stay separate",()=>{
  const dup={...sample,id:"second",title:" programme ",source:"https://example.test/second"};
  const one=reconcile([sample,dup],today);
  assert.equal(one.length,1);
  assert.equal(one[0].sources.length,2);
  for(const patch of [{category:"residence"},{applicant:"Returning"},{campus:"South"},{term:"Semester 2"},{intake:2028}])
    assert.equal(reconcile([sample,{...dup,...patch}],today).length,2);
  const [conflict]=reconcile([{...sample,watch:{fundingId:"not-real",group:"New"}},{...dup,closingDate:"2026-12-21"}],today);
  assert.equal(conflict.state,"conflicting");
  assert.equal(conflict.current,false);
  assert.equal(conflict.watch,undefined);
  assert.equal(filterDates([conflict],readDates(new URLSearchParams("from=2026-12-10"))).length,0);
});

test("Stage 05 · reviewed manifest, publication gates, shifted date, withdrawal, monitor changes and no calendar writes",async()=>{
  const result=await board(today);
  const {list}=result;
  assert.equal(result.current,15);
  assert.equal(list.filter(x=>x.watch).length,7);
  assert.equal(list.find(x=>x.id==="cc-date-ul-residence-2027").state,"closed");
  assert.equal(list.find(x=>x.id==="cc-date-ul-mba-2027").state,"closing");
  assert.equal(list.find(x=>x.id.endsWith("funza-2")).state,"conflicting");
  assert.equal(list.find(x=>x.id.endsWith("funza-1")).state,"open");
  assert.equal(list.find(x=>x.id==="cc-date-su-waitlist-2027").state,"opening");
  assert.equal(list.find(x=>x.id==="cc-date-pe-occupational-2027").state,"unknown");
  assert.equal(list.filter(x=>x.category==="tvet" && x.current).length,0);
  assert.equal(list.filter(x=>x.category==="tvet" && x.campus==="Namaqualand").length,2);
  assert.equal(list.find(x=>x.id==="cc-uj-civil-contact-2027").closesAt,"2026-10-31T12:00:00+02:00");
  if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/dates.json",JSON.stringify(list,null,2));
  const row="cc-date-polokwane-2027";
  sqlite.exec("SAVEPOINT before_edit");
  try {
    sqlite.prepare("UPDATE verification_records SET status='pending_verification' WHERE record_id=?").run(row);
    assert.equal((await board(today)).current,14);
    sqlite.prepare("UPDATE verification_records SET status='verified' WHERE record_id=?").run(row);
    sqlite.prepare("UPDATE content_records SET payload_json=json_set(payload_json,'$.closingDate','2026-12-20','$.closesAt','2026-12-20T16:30:00+02:00') WHERE id=?").run(row);
    const after=(await board(today)).list.filter(x=>x.id===row);
    assert.equal(after.length,1);
    assert.equal(after[0].event,"2026-12-20");
    sqlite.prepare("UPDATE content_records SET status='archived',is_active='false' WHERE id=?").run(row);
    assert.equal((await board(today)).current,14);
    sqlite.exec("UPDATE funding_source_checks SET status='changed' WHERE source_id='mqa-renew'");
    const changed=(await board(today)).list.find(x=>x.id.endsWith("mqa-renewal-1"));
    assert.equal(changed.state,"unknown");
    assert.equal(changed.watch,undefined);
    assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM funding_watches").get().n,0);
  } finally {sqlite.exec("ROLLBACK TO before_edit; RELEASE before_edit");}
});

env.DB=db;
env.COURSECOMPASS_PROFILE_KEY=Buffer.alloc(32,7).toString("base64");
const email="oai-authenticated-user-email";
const base="http://localhost";
const worker=(await import("../dist/server/index.js")).default;
async function get(path,headers={},data) {
  const url=new URL(path,base);
  assert.equal(url.origin,base,"Never follow provider submissions");
  return worker.fetch(new Request(url,data?{method:"POST",headers:{...headers,origin:base,"Content-Type":"application/json"},body:JSON.stringify(data)}:{headers}),
    {ASSETS:{fetch:async()=>new Response("",{status:404})}},{waitUntil(){},passThroughOnException(){}});
}
async function page(path,h) {
  const res=await get(path,h);
  assert.equal(res.status,200,path);
  assert.match(res.headers.get("cache-control")??"",/no-store/);
  return parseHTML(await res.text()).document;
}
const href=e=>e?.getAttribute("href");
const tool=(d,id)=>d.querySelector('[data-tool="'+id+'"] .tf-open');
const watch="/api/v1/me/funding-watches";
const dates="/application-deadlines";
const correction="/api/v1/corrections";
const filters={fundingId:"cc-funding-funza",group:"first_time",windowId:"funza-1"};
function clock(t) {t.mock.timers.enable({apis:["Date"],now:today.getTime()});}
test("Stage 05 · replay observed public monitor flags with synthetic accounts and reviewed seed data",async t=>{
  clock(t);
  sqlite.exec("SAVEPOINT observed");
  try {
    const flags={dsac:"unavailable","etdp-nwu":"checked",funza:"unavailable","funza-faq":"unavailable",
      "mqa-renew":"unavailable","wits-faso":"changed","wits-wraf":"manual_review",
      "wits-scholar":"checked","wits-sponsor":"manual_review"};
    for(const [id,status] of Object.entries(flags))sqlite.prepare("UPDATE funding_source_checks SET status=? WHERE source_id=?").run(status,id);
    const result=await board(today);
    assert.equal(result.current,12);
    assert.equal(result.list.filter(r=>r.watch).length,4);
    assert.equal(result.list.filter(r=>r.provider==="Wits" && r.state==="unknown").length,3);
    assert.equal((await page("/product?goal=apply")).querySelector("[data-date-count]").getAttribute("data-date-count"),"12");
    assert.match((await page(dates+"?provider=Wits")).querySelector("#results").textContent,/Review due/);
    if (process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/observed.json",JSON.stringify({flags,...result},null,2));
  } finally {sqlite.exec("ROLLBACK TO observed; RELEASE observed");}
});

test("Stage 05 · filtered alias, exact date, separate residence, no midnight, empty results, pages and recovery",async t=>{
  clock(t);
  const q="?category=funding&provider=Polokwane+Municipality&intake=2027&state=closing&from=2026-12-18&to=2026-12-18";
  const legacy=await get("/deadlines"+q+"&secret=ignored");
  assert.equal(legacy.status,308);
  const location=new URL(legacy.headers.get("location"),base);
  assert.equal(location.pathname+location.search,dates+q);
  const page1=await page(dates+q);
  assert.equal(page1.querySelectorAll(".dates-card").length,1);
  assert.match(page1.querySelector(".dates-card").textContent,/16:30 SAST/);
  const pe=await page(dates+"?category=tvet&state=unknown");
  assert.match(pe.querySelector("#cc-date-pe-occupational-2027").textContent,/Port Elizabeth/);
  const conflict=await page(dates+"?state=conflicting");
  assert.match(conflict.querySelector(".dates-card").textContent,/30 Nov 2026.*02 Dec 2026/);
  assert.equal(conflict.querySelector(".dates-window a"),null);
  assert.match((await page(dates+"?category=tvet&from=2027-01-01")).querySelector("#results").textContent,/No dates match/);
  assert.match((await page(dates+"?from=2027-02-01&to=2027-01-31")).querySelector("#results").textContent,/Clear the end date/);
  const results=await page(dates+"?category=course");
  const next=href(results.querySelector('.dates-pages [rel="next"]'));
  assert.match(next,/category=course&page=2/);
  assert.ok((await page(next)).querySelector(".dates-card"));
  const original=db.prepare;
  try {
    db.prepare=(sql,...args)=>{if(sql.includes("v.source_title AS sourceTitle")) throw Error("offline");return original(sql,...args)};
    const outage=await page(dates+q);
    assert.equal(href(outage.querySelector('.dates [role="alert"] a')),dates+q);
    assert.equal(outage.querySelector(".dates-total"),null);
    assert.equal((await page("/product")).querySelector("[data-date-count]"),null);
  } finally {db.prepare=original;}
  assert.equal((await page("/product")).querySelector("[data-date-count]").getAttribute("data-date-count"),"15");
  sqlite.exec("SAVEPOINT hidden; UPDATE content_records SET is_active='false'");
  try {
    const empty=await page(dates);
    assert.ok(empty.querySelector('.dates-note a[href^="https:"]'));
    assert.equal(empty.querySelector(".dates-total"),null);
    assert.equal((await page("/product")).querySelector("[data-date-count]"),null);
  } finally {sqlite.exec("ROLLBACK TO hidden; RELEASE hidden");}
});

for(const mode of ["guest","free","ultra","expired"]) test("Stage 05 · "+mode+" · Products, official sources, corrections, watches and gated reminder previews",async t=>{
  clock(t);
  const guest=mode==="guest";
  const h=guest?{}:{[email]:"dates-"+mode+"@example.test"};
  if(!guest){
    const id=(await (await get("/api/v1/me",h)).json()).data.user.id;
    if(mode!=="free")sqlite.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,'ultra',?,'2026-12-10','test')").run(mode,id,mode==="expired"?"expired":"active");
  }
  const finder=await page("/product",h);
  const url=href(tool(finder,"official_deadlines"));
  assert.equal(url,dates);
  const tvet=href(finder.querySelector('[data-tool="official_deadlines"] a[href*="category=tvet"]'));
  assert.equal(tvet,dates+"?category=tvet");
  const notices=await page(tvet,h);
  const campus=notices.querySelector("#cc-date-cjc-ellis-park-2027");
  assert.ok(campus);
  const campusReport=await page(href(campus.querySelector(".dates-report")),h);
  if(!guest) assert.equal(campusReport.querySelector("#correction-record").getAttribute("value"),campus.id);
  const campusPayload={recordType:"deadline",recordId:campus.id,message:"Synthetic TVET campus deadline check only."};
  assert.equal((await get(correction,h,campusPayload)).status,guest?401:201);
  assert.equal(notices.querySelector("[data-funding], .dates-total"),null);
  assert.match(notices.querySelector("#results").textContent,/No current or upcoming TVET dates/);
  assert.equal((await get(watch,h,{filters:{fundingId:"cc-date-false-bay-cook-2027"}})).status,guest?401:422);
  const courses=href(tool(finder,"official_apply"));
  assert.equal(courses,"/courses");
  assert.ok((await page(courses,h)).querySelector("main"));
  // The course list loads after hydration. Use the same query as the client.
  const response=await get("/api/v1/catalogue/programmes?page=1&pageSize=100",h);
  const course=(await response.json()).data.offerings.find(o=>o.id.includes("chemical"));
  assert.ok(course);
  const selected=await page("/courses/"+course.id,h);
  assert.ok(selected.querySelector('main a[href="'+course.application.informationUrl+'"]'));
  const guide=href(selected.querySelector('a[href^="/api/v1/applications/open"]'));
  const result=await get(guide,h);
  assert.equal(result.status,303);
  assert.equal(new URL(result.headers.get("location"),base).origin,base);
  const list=await page(url,h);
  const card=list.querySelector('[data-record="cc-funding-etdp-nwu-etdp-nwu-1"]');
  assert.equal(href(card.querySelector(".dates-source a")),"https://studies.nwu.ac.za/node/22933");
  assert.match(card.textContent,/time not stated/);
  assert.doesNotMatch(card.textContent,/00:00/);
  assert.equal(list.querySelectorAll('.dates form:not([method="get"])').length,0);
  const report=href(card.querySelector(".dates-report"));
  const edit=await page(report,h);
  if(guest) assert.match(href(edit.querySelector('main a[href^="/signin-with-chatgpt"]')),/return_to=.*deadline/);
  else assert.equal(edit.querySelector("#correction-record").getAttribute("value"),card.id);
  const payload={recordType:"deadline",recordId:card.id,message:"Synthetic evidence review only, no external submission.",sourceUrl:"https://example.test/notice"};
  assert.equal((await get(correction,h,payload)).status,guest?401:201);
  assert.equal((await get("/api/v1/me/features/personalised_reminders",h)).status,guest?401:mode==="ultra"?200:403);
  for(const id of ["funding_watch","source_corrections"]){
    const target=href(tool(finder,id));
    if(guest)assert.match(target,/signin-with-chatgpt/);
    else assert.ok((await page(target,h)).querySelector("main"));
  }
  const first=await page(dates+"?provider=Department+of+Basic+Education",h);
  const button=first.querySelector("[data-funding]");
  assert.equal(!!button,!guest);
  if(button) assert.equal(button.getAttribute("data-group"),"first_time");
  assert.equal((await get(watch,h,{filters})).status,guest?401:201);
  for(const bad of [{...filters,group:"existing_returning",windowId:"funza-2"},{...filters,windowId:"funza-2"},{fundingId:"cc-date-polokwane-2027"},{fundingId:"cc-funding-nsfas-loan"},{fundingId:"cc-funding-absa-study"}]){
    assert.equal((await get(watch,h,{filters:bad})).status,guest?401:422);
  }
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM funding_notifications").get().n,0);
});

test("Stage 05 · six preview modes suppress opt-in and reject both writes independently",async t=>{
  clock(t);
  const h={[email]:"calendar-admin@example.test"};
  await get("/api/v1/me",h);
  sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(h[email]);
  const matrix=await page("/admin/plans",h);
  assert.match(matrix.querySelector("main").textContent,/Feature library/);
  const policy=(await (await get("/api/admin/plans",h)).json()).data.active.policy;
  for (const id of ["official_deadlines","official_apply","funding_watch","source_corrections"]){
    assert.equal(policy.rules[id].minimumPlan,"free");
    assert.equal(policy.rules[id].status,"available");
  }
  for(const mode of ["guest","free","plus","pro","ultra","inspection"]){
    const start=await get("/api/plan-preview",h,{mode});
    const session={...h,cookie:start.headers.get("set-cookie").split(";")[0]};
    const finder=await page("/product",session);
    const list=await page(href(tool(finder,"official_deadlines")),session);
    assert.ok(list.querySelector(".dates-card"));
    assert.equal(list.querySelector("[data-funding]"),null);
    assert.equal((await get("/api/admin/funding",session,{action:"review_source",sourceId:"wits-faso"})).status,403);
    assert.equal((await get(correction,session,{recordType:"deadline"})).status,403);
    assert.equal((await get(watch,session,{filters})).status,403);
    assert.equal((await get("/api/plan-preview",session,{mode:"exit"})).status,200);
  }
});

test("Stage 05 · only an opted-in, matching supported funding group gets a deduplicated in-app event",async()=>{
  const notify=load("lib/funding/monitor.ts").createFundingNotifications;
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM funding_watches").get().n,3);
  sqlite.exec("UPDATE funding_source_checks SET status='changed' WHERE source_id='funza'");
  assert.equal(await notify(db,today),0);
  sqlite.exec("UPDATE funding_source_checks SET status='checked' WHERE source_id='funza'");
  assert.equal(await notify(db,today),3);
  assert.equal(await notify(db,today),0);
  for(const r of sqlite.prepare("SELECT event_key FROM funding_notifications").all()) assert.match(r.event_key,/funza-1/);
});

test("Stage 05 · recoverable watch and correction errors, eligibility and account isolation",async t=>{
  clock(t);
  const h={[email]:"retry-dates@example.test"};
  await get("/api/v1/me",h);
  const input={recordType:"deadline",recordId:"cc-date-polokwane-2027",message:"Synthetic record to exercise queue recovery."};
  const original=db.prepare;
  try {
    db.prepare=(sql,...values)=>{
      if (/INSERT INTO (funding_watches|correction_requests)/.test(sql)) throw Error("test offline");
      return original(sql,...values);
    };
    assert.equal((await get(watch,h,{filters})).status,503);
    assert.equal((await get(correction,h,input)).status,503);
  } finally {db.prepare=original;}
  assert.equal((await get(watch,h,{filters})).status,201);
  assert.equal((await get(watch,h,{filters})).status,409);
  assert.equal((await get(correction,h,input)).status,201);
  assert.equal((await (await get(watch,h)).json()).data.length,1);
  assert.equal((await (await get(watch,{[email]:"other-dates@example.test"})).json()).data.length,0);
  sqlite.prepare("UPDATE user_accounts SET status='suspended' WHERE email=?").run(h[email]);
  assert.equal((await get(watch,h,{filters})).status,401);
  assert.equal((await get(correction,h,input)).status,401);
  const publicDates=await page(dates,h);
  assert.ok(publicDates.querySelector(".dates-card"));
});

test("Stage 05 · TVET review upgrades a prior release once, respects withdrawals and gives a way out of empty filters",async t=>{
  clock(t);
  const {db:database,sqlite:store,load:read}=catalogueFixture();
  const service=read("lib/deadlines/server.ts");
  // A v49 database already has its original marker, including any subsequent editorial changes.
  store.prepare("INSERT INTO platform_settings(key,value_json,updated_by_email,updated_at) VALUES(?,?,?,?)")
    .run("dates-2026-12-13","{}","test@example.test","2026-12-13");
  await service.ensureDates(database);
  assert.equal(store.prepare("SELECT count(*) AS n FROM content_records WHERE record_type='deadline'").get().n,9);
  assert.equal(store.prepare("SELECT count(*) AS n FROM verification_records WHERE record_type='deadline'").get().n,9);
  store.exec("UPDATE content_records SET is_active='false' WHERE id='cc-date-false-bay-cook-2027'");
  await service.ensureDates(database);
  assert.equal(store.prepare("SELECT count(*) AS n FROM content_records WHERE record_type='deadline' AND is_active='true'").get().n,8);
  const scope="?category=tvet&provider=False+Bay+TVET+College&intake=2027";
  const empty=await page(dates+scope+"&from=2026-12-13");
  assert.match(empty.querySelector("#results").textContent,/No dates match/);
  assert.equal(empty.querySelector(".dates-total"),null);
  const back=href(empty.querySelector('#results [role="status"] a'));
  assert.equal(back,dates+scope+"#results");
  const full=await page(back);
  const cards=[...full.querySelectorAll(".dates-card")];
  assert.equal(cards.length,8);
  assert.equal(new Set(cards.map(x=>x.id)).size,8);
  for(const row of cards){
    assert.equal(row.dataset.state,"closed");
    assert.match(row.textContent,/No closing date on file/);
    assert.equal(href(row.querySelector(".dates-source a")),"https://falsebaycollege.co.za/study-here/apply-now/");
    assert.equal(href(row.querySelector(".dates-report")),"/corrections?deadline="+row.id);
    assert.equal(row.querySelector(".dates-window a, [data-funding]"),null);
  }
  const cjc=await page(dates+"?provider=Central+Johannesburg+TVET+College");
  assert.match(cjc.querySelector('[data-state="unknown"]').textContent,/Ellis Park.*No date confirmed/);
  assert.equal(cjc.querySelector(".dates-total"),null);
});

test("Stage 05 · older renewal disagreement survives an unrelated publication while the first-time window stays usable",async t=>{
  clock(t);
  const {fundingView}=load("lib/funding/model.ts");
  const funza=load("lib/funding/release.json").find(x=>x.id===filters.fundingId);
  const later=fundingView({...funza,checkedOn:"2026-12-14"},new Date("2026-12-15T12:00:00Z"));
  assert.deepEqual(later.windowStates.map(x=>x.disputed),[false,true]);
  assert.equal(later.windowStates[1].status,"review_due");
  assert.equal(fundingView({...funza,fundingYear:2028},today).windowStates[1].disputed,false);
  const item=(await page(dates+"?state=conflicting")).querySelector(".dates-card");
  assert.match(item.textContent,/All listed closing dates have passed/);
  assert.match(item.textContent,/Returning bursars/);
  const mixed=[sample,{...sample,closingDate:"2026-12-21"}];
  assert.equal(reconcile(mixed,new Date("2026-12-21T21:59:59Z"))[0].allClosingsPast,false);
  assert.equal(reconcile(mixed,new Date("2026-12-21T22:00:00Z"))[0].allClosingsPast,true);
});

test("Stage 05 · failed Wits check blocks acknowledgement and watches, then a successful check still needs an authorised reviewer",async t=>{
  clock(t);
  const h={[email]:"review-dates@example.test"};
  const user={[email]:"learner-dates@example.test"};
  await get("/api/v1/me",h);
  sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(h[email]);
  const sourceId="wits-faso", endpoint="/api/admin/funding", checkedAt="2026-12-13T07:00:00.000Z";
  const input={action:"review_source",sourceId,checkedAt,reason:"Synthetic comparison of both registration windows and transitional accommodation."};
  const old=sqlite.prepare("SELECT * FROM funding_source_checks WHERE source_id=?").get(sourceId);
  const count=()=>sqlite.prepare("SELECT count(*) n FROM funding_watches").get().n;
  const before=count();
  try {
    sqlite.prepare("UPDATE funding_source_checks SET status='changed',error=?,excerpt=?,checked_at=? WHERE source_id=?")
      .run("Official source returned HTTP 530.",JSON.stringify({observedFingerprint:"a".repeat(64)}),checkedAt,sourceId);
    assert.equal((await get(endpoint,{},input)).status,401);
    assert.equal((await get(endpoint,user,input)).status,403);
    const failed=await get(endpoint,h,input);
    assert.equal(failed.status,422);
    assert.match((await failed.json()).error.message,/successful source check/);
    const held=await page(dates+"?provider=Wits",user);
    assert.equal(held.querySelectorAll('[data-state="unknown"]').length,3);
    assert.equal(held.querySelector(".dates-total, [data-funding]"),null);
    assert.match(held.querySelector("#results").textContent,/notice changed/);
    assert.doesNotMatch(held.querySelector("#results").textContent,/15 Jan 2027/);
    const clean=load("lib/deadlines/funding-review.json").filter(x=>x.id.includes("wits"));
    for(const r of clean){
      const data={filters:{fundingId:r.id,group:r.group,windowId:r.window}};
      assert.equal((await get(watch,user,data)).status,422);
    }
    assert.equal(count(),before);
    sqlite.exec("UPDATE funding_source_checks SET error='' WHERE source_id='wits-faso'");
    assert.equal((await get(endpoint,h,{...input,checkedAt:"stale"})).status,422);
    assert.equal((await board(today)).current,12);
    const enabled=await get(endpoint,h,input);
    assert.equal(enabled.status,200);
    const result=await board(today);
    assert.equal(result.current,15);
    assert.equal(result.list.filter(x=>x.watch).length,7);
    assert.equal((await get(endpoint,h,input)).status,422);
    assert.equal(count(),before);
  } finally {
    sqlite.prepare("UPDATE funding_source_checks SET status=?,error=?,excerpt=?,fingerprint=?,checked_at=? WHERE source_id=?")
      .run(old.status,old.error,old.excerpt,old.fingerprint,old.checked_at,sourceId);
  }
});

test("Stage 05 · a provider page reverting to the first version cannot automatically clear a pending review",async()=>{
  const local=catalogueFixture();
  await local.load("lib/funding/server.ts").ensureFundingRelease();
  const monitor=local.load("lib/funding/monitor.ts");
  const initial="Synthetic Wits notice for the academic year with information about funding and accommodation. ".repeat(3);
  for(const [i,body] of [initial,initial+" Revisions.",initial].entries()){
    local.sqlite.exec("UPDATE funding_source_checks SET next_check_at='2099-01-01'; UPDATE funding_source_checks SET next_check_at='2026-01-01' WHERE source_id='wits-faso'");
    await monitor.runFundingMonitor(local.db,async()=>new Response("<main>"+body+"</main>",{headers:{"Content-Type":"text/html"}}),new Date(today.getTime()+i*3600000));
    assert.equal(local.sqlite.prepare("SELECT status FROM funding_source_checks WHERE source_id='wits-faso'").get().status,i===0?"checked":"changed");
  }
});
