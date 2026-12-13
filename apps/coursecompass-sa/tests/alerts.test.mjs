import test from "node:test";
import assert from "node:assert/strict";
import {writeFileSync,readFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {env} from "./cloudflare-workers-mock.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";
const {db,sqlite,load}=catalogueFixture();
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

const {views,link,quiet}=load("lib/alerts/model.ts");
const {runAlerts}=load("lib/alerts/job.ts");
const funding=load("lib/funding/monitor.ts");
const proof=[],runs=[];
const base=new Date('2026-12-13T08:00:00Z'),municipal="cc-date-polokwane-2027";
const clock=t=>t.mock.timers.enable({apis:["Date"],now:base.getTime()});
const write=(file,d)=>{if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/"+file,JSON.stringify(d,null,2));};
async function user(name,plan="free"){
 if(name==="guest")return {};
 const h={[email]:name+"-ten@example.test"};
 const id=(await(await request("/api/v1/me",h)).json()).data.user.id;
 if(plan!=="free")sqlite.prepare("INSERT OR IGNORE INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,?,'active','2026-12-13','ten')").run(name,id,plan);
 return h;
}
const path=v=>"/api/v1/me/alerts/"+v;
async function data(h,v="inbox"){
 const r=await request(path(v),h);assert.equal(r.status,200,v);return (await r.json()).data;
}
async function send(h,v,body,code=200,owner){
 const res=await request(path(v),{...h,"x-alert-owner":owner??(await data(h,v)).owner},body);
 const reply=await res.json();
 assert.equal(res.status,code,v+" "+body.action+" "+JSON.stringify(reply.error));return reply.data;
}
const search={action:"searches",category:"all",q:"Polokwane"};
const reminder={action:"reminders",target:municipal,offset:3};
async function run(when=base,dryRun=false){
 const result=await runAlerts({now:new Date(when),dryRun});runs.push(result);return result;
}
function scoped(t){clock(t);sqlite.exec("SAVEPOINT alerts");t.after(()=>sqlite.exec("ROLLBACK TO alerts; RELEASE alerts"));}
function change(day,stamp,approve=true){
 sqlite.prepare("UPDATE content_records SET payload_json=json_set(payload_json,'$.closingDate',?,'$.closesAt',?),updated_at=? WHERE id=?")
   .run(day,day+"T16:30:00+02:00",stamp,municipal);
 if(approve)sqlite.prepare("UPDATE verification_records SET updated_at=?,status='verified' WHERE record_id=?").run(stamp,municipal);
}
async function journey(h,mode){
 const doc=await page("/product?q=alerts",h),guide=await page("/product/application-tracker",h);
 assert.ok(doc.querySelector('.tf-alerts a[href="/alerts"]'));
 assert.match(doc.querySelector('.tf-alerts').textContent,/Example only.*18 to 20 December/);
 assert.ok(doc.querySelector('.tf-alerts a[href^="https://www.polokwane.gov.za/"]'));
 for(const [view,id] of Object.entries(views)){
  const item=doc.querySelector('[data-tool="'+id+'"]'),url=link(view);
  assert.ok(item,id);
  const eligible=view==="inbox"?mode!=="guest":["inspection","ultra","pro"].includes(mode)||mode===view&&view!=="digest";
  const click=item.querySelector(".tf-open")?.getAttribute("href");
  if(view!=="inbox")assert.equal(click,eligible?url:undefined,mode+id);
  else if(mode!=="guest")assert.equal(click,"/bursaries");
  const screen=await page(view==="inbox"?"/alerts":click??url,h);
  assert.equal(screen.querySelector(".alerts").dataset.decision,item.dataset.decision);
  assert.equal(guide.querySelector('[data-feature="'+id+'"]').dataset.decision,item.dataset.decision);
  assert.equal(!!screen.querySelector("[data-alerts]"),eligible);
  const api=await request(path(view),h);
  assert.match(api.headers.get("cache-control"),/no-store/);
  assert.equal(api.status,eligible?200:mode==="guest"?401:403,mode+id);
  const response=await api.json();
  const act=view==="searches"?search:view==="reminders"?reminder:view==="shortlist"?{action:"shortlist"}:view==="inbox"?{action:"hours",start:0,end:0}:{action:"read",id:"invalid"};
  if(!eligible)assert.equal((await request(path(view),h,act)).status,api.status);
  else{
   const d=response.data;
   assert.equal(d.simulation,mode==="inspection");
   if(mode==="inspection"){assert.equal(d.free.length+d.items.length+d.rules.length,0);await send(h,view,act,403,d.owner);}
   else if(view!=="digest")await send(h,view,act,view==="inbox"?200:201,d.owner);
  }
  proof.push({mode,view,id,decision:item.dataset.decision,api:api.status,route:url,result:"PASS"});
 }
}
for(const mode of ["guest","free","plus","pro","ultra","expired","searches","shortlist","reminders","digest"])test("Stage 10 · "+mode+" · Products, guides, gated routes, preferences and APIs",async t=>{
 scoped(t);const h=await user(mode,["plus","pro","ultra"].includes(mode)?mode:"free");
 if(mode==="expired"||Object.hasOwn(views,mode))sqlite.prepare("INSERT INTO feature_grants(id,owner_id,feature,plan,expires_at,source) SELECT ?,id,?,?,?,'ten' FROM user_accounts WHERE email=?").run(mode,views[mode]??null,mode==="expired"?"pro":null,mode==="expired"?"2020-01-01":null,h[email]);
 await journey(h,mode);
});
test("Stage 10 · independent admin inspection, no learner access to dispatch, dry run by default",async t=>{
 scoped(t);
 const h=await user("staff","pro");await send(h,"searches",search,201);
 const args={jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"alerts_dispatch_batch",arguments:{}}};
 const call=async headers=>(await(await request("/mcp",headers,args)).json()).result;
 assert.equal((await call(h)).isError,true);
 sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(h[email]);
 const check=await call(h);
 assert.equal(JSON.parse(check.content[0].text).dryRun,true);
 const res=await request("/api/plan-preview",h,{mode:"inspection"});
 const sim={...h,cookie:res.headers.get("set-cookie").split(";")[0]};
 await journey(sim,"inspection");
 assert.equal((await data(h)).rules.length,1);
 write("alerts-access.json",proof);
});
test("Stage 10 · reviewed change, dry run, idempotent replay, stale update, correction, pause and isolation",async t=>{
 scoped(t);
 const a=await user("a","pro"),b=await user("b","pro"),c=await user("c","pro"),expired=await user("expiredcase");
 sqlite.prepare("INSERT INTO feature_grants(id,owner_id,plan,expires_at,source) SELECT 'exp',id,'pro','2026-12-13T08:30:00Z','ten' FROM user_accounts WHERE email=?").run(expired[email]);
 for(const h of [a,b,c,expired])await send(h,"searches",search,201);
 const choice=(await data(c)).rules[0];
 await send(c,"inbox",{action:"pause",id:choice.id,revision:choice.revision,free:false});
 assert.equal((await run()).created,0);
 change("2026-12-20","2026-12-13T08:10:00Z",false);
 assert.equal((await run("2026-12-13T09:00Z")).created,0);
 change("2026-12-20","2026-12-13T08:11:00Z");
 const changes=sqlite.prepare("SELECT total_changes() n").get().n;
 const dry=await run("2026-12-13T09:00Z",true);assert.equal(dry.wouldCreate,2);assert.equal(dry.ineligible,1);
 assert.equal(sqlite.prepare("SELECT total_changes() n").get().n,changes);
 assert.equal((await run("2026-12-13T09:00Z")).created,2);
 assert.equal((await run("2026-12-13T09:00Z")).created,0);
 const ad=await data(a,"digest"),bd=await data(b,"digest");
 assert.equal(ad.items.length,1);assert.equal(bd.items.length,1);
 const item=ad.items[0],id=item.id;
 assert.equal(item.detail.previous.close,"2026-12-18");assert.equal(item.detail.current.close,"2026-12-20");
 assert.equal(item.href,"/application-deadlines?record="+municipal+"#"+municipal);
 assert.ok((await page(item.href,a)).querySelector("#"+municipal));
 assert.equal((await data(c)).items.length+(await data(expired)).items.length,0);
 await send(b,"digest",{action:"read",id},409);
 await send(b,"digest",{action:"dismiss",id},409);
 await send(b,"inbox",{action:"hours",start:8,end:9},409,ad.owner);
 await send(a,"digest",{action:"read",id});assert.equal((await data(a)).items[0].read,true);
 await send(a,"digest",{action:"dismiss",id});assert.equal((await data(a)).items.length,0);
 change("2026-12-19","2026-12-13T09:10:00Z");
 assert.equal((await run("2026-12-13T09:30Z")).created,2);
 assert.equal((await data(a)).items[0].detail.previous.close,"2026-12-20");
 assert.ok((await data(b)).items.find(n=>n.id===bd.items[0].id).stale);
 write("synthetic-change.json",{evidence:item.detail,href:item.href,expected:2,replayed:0});
});

test("Stage 10 · quiet hours, SAST rollover, reschedule supersedes the old reminder and opt-out",async t=>{
 scoped(t);const a=await user("remind","pro");
 await send(a,"reminders",{...reminder,offset:9},422);
 await send(a,"reminders",reminder,201);
 await send(a,"reminders",reminder,409);
 await send(a,"inbox",{action:"hours",start:21,end:7});
 change("2026-12-20","2026-12-13T08:20:00Z");
 assert.equal((await run("2026-12-13T19:00Z")).quiet,1);
 assert.equal((await run("2026-12-14T04:59Z")).created,0);
 assert.equal((await run("2026-12-14T05:00Z")).created,1);
 assert.equal((await run("2026-12-15T08:00Z")).created,0);
 await send(a,"inbox",{action:"hours",start:0,end:0});
 assert.equal((await run("2026-12-16T21:59Z")).created,0);
 assert.equal((await run("2026-12-16T22:00Z")).created,1);
 assert.equal((await run("2026-12-16T22:00Z")).created,0);
 const d=await data(a),r=d.rules[0];
 assert.equal(d.items[0].detail.type,"reminder");assert.equal(d.items[0].detail.current.close,"2026-12-20");
 sqlite.exec("UPDATE subscription_events SET status='cancelled' WHERE event_id='remind'");
 await send(a,"inbox",{action:"remove",free:false,id:r.id,revision:r.revision});
 assert.equal((await data(a)).rules.length,0);
 assert.equal(quiet({start:8,end:12},new Date("2026-12-13T07:00Z")),true);
});
test("Stage 10 · failed fetch and unreviewed source held, Free and Pro overlap shares one in-app receipt",async t=>{
 scoped(t);const a=await user("combined","pro"),b=await user("freeonly"),c=await user("paused");
 const input={filters:{q:"ETDP",type:"bursary",group:"qualifying_unemployed_students",fundingId:"cc-funding-etdp-nwu",windowId:"etdp-nwu-1"}};
 for(const h of [a,b,c])assert.equal((await request("/api/v1/me/funding-watches",h,input)).status,201);
 const f=(await data(c)).free[0];
 await send(c,"inbox",{action:"pause",free:true,id:f.id});
 const status=s=>sqlite.prepare("UPDATE funding_source_checks SET status=? WHERE source_id='etdp-nwu'").run(s);
 status("unavailable");
 const empty=await send(a,"searches",{...search,q:"ETDP"},201);
 assert.equal(empty.matched,0);
 assert.equal(await funding.createFundingNotifications(db,base),0);assert.equal((await run()).created,0);
 status("changed");assert.equal((await run()).created,0);assert.equal(await funding.createFundingNotifications(db,base),0);
 status("checked");
 await send(b,"inbox",{action:"hours",start:8,end:11});
 assert.equal((await run()).created,1);
 assert.equal(await funding.createFundingNotifications(db,base),0);
 assert.equal(await funding.createFundingNotifications(db,new Date("2026-12-13T10:00Z")),1);
 assert.equal((await run()).created,0);
 assert.equal((await data(a)).items.length,1);assert.equal((await data(b)).items.length,1);assert.equal((await data(c)).items.length,0);
 await send(c,"inbox",{action:"resume",free:true,id:f.id});
 assert.equal(await funding.createFundingNotifications(db,base),1);
 await send(c,"inbox",{action:"remove",free:true,id:f.id});
 assert.equal((await data(c)).free.length,0);
});
test("Stage 10 · saved programme APS change matches shortlist and search once, no notices on page reads",async t=>{
 scoped(t);
 const h=await user("dual","pro"),course="cc-nwu-potchefstroom-chemical-contact-2027";
 sqlite.prepare("INSERT INTO favourites VALUES('fav',?,'programme',?,'2026-12-13')").run(h[email],course);
 await send(h,"shortlist",{action:"shortlist"},201);
 await send(h,"searches",{...search,q:"chemical"},201);
 sqlite.prepare("UPDATE content_records SET payload_json=json_set(payload_json,'$.requirements.minimumAps',35),updated_at='2026-12-13T08:10:00Z' WHERE id=?").run(course);
 sqlite.prepare("UPDATE verification_records SET updated_at='2026-12-13T08:11:00Z' WHERE record_id=?").run(course);
 assert.equal((await data(h)).items.length,0);
 assert.equal((await run("2026-12-13T08:12Z")).created,1);assert.equal((await run("2026-12-13T08:12Z")).created,0);
 const n=(await data(h,"digest")).items[0];assert.equal(n.href,"/courses/"+course);assert.match(n.detail.why,/34.*35/);
 const original=db.prepare;
 try{db.prepare=(sql,...args)=>{if(sql.includes("FROM alert_rules"))throw Error("offline");return original(sql,...args);};
 assert.equal((await request(path("inbox"),h)).status,503);}finally{db.prepare=original;}
 assert.equal((await data(h)).items.length,1);
 assert.doesNotMatch(JSON.stringify(runs),/example.test|@|user_email|filters_json|selector/);
 write("alert-runs.json",runs);
 assert.match(readFileSync("app/alerts/alerts.css","utf8"),/prefers-reduced-motion:reduce.*animation:none/);
});
