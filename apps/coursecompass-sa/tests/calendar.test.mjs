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
import {createHash} from "node:crypto";
env.COURSECOMPASS_PROFILE_KEY=Buffer.alloc(32,7).toString("base64");
const {modes,pathFor,eventStamp,makeEvents,disposition,orderTasks,timeText}=load("lib/calendar/model.ts");
const {board}=load("lib/deadlines/server.ts");
const {evidence,reconcile}=load("lib/deadlines/model.ts");
const now=new Date("2026-12-13T10:00:00+02:00"),proof=[];
const save=(file,data)=>{if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/"+file,typeof data==="string"?data:JSON.stringify(data,null,2));};
const clock=t=>t.mock.timers.enable({apis:["Date"],now:now.getTime()});
const route=mode=>"/api/v1/me/calendar/"+mode;
async function identity(mode,plan){
  if(mode==="guest")return {};
  const h={[email]:mode+"-stage9@example.test"};
  const id=(await (await request("/api/v1/me",h)).json()).data.user.id;
  if(plan)sqlite.prepare("INSERT OR IGNORE INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,?,'active','2026-12-13','stage9')").run(mode,id,plan);
  if(mode==="expired"||Object.hasOwn(modes,mode))
    sqlite.prepare("INSERT OR IGNORE INTO feature_grants(id,owner_id,feature,plan,expires_at,source) VALUES(?,?,?,?,?,'stage9')")
      .run(mode,id,modes[mode]??null,mode==="expired"?"pro":null,mode==="expired"?"2020-01-01":null);
  return h;
}
const owned=(h,data)=>({...h,"x-calendar-owner":data.owner});
async function read(h,v){
  const r=await request(route(v),h);assert.equal(r.status,200,v+" "+r.status);
  return (await r.json()).data;
}
async function post(h,v,data,body,code=200){
  const r=await request(route(v),owned(h,data),body.action==="export"?body:{version:data.version,...body});
  assert.equal(r.status,code,v+" "+body.action+" "+r.status);
  return r;
}
const task={action:"task",title:"Request sample certificate",due:"2026-12-12",priority:"High",link:"",note:"PRIVATE-NOTE-823"};
async function journey(h,mode){
  const doc=await page("/product?goal=apply",h);
  assert.ok(doc.querySelector(".tf-calendar"));
  const guide=await page("/product/application-tracker",h);
  assert.match(guide.textContent,/Track applications free/);
  assert.match(guide.textContent,/Plan deadlines with Pro/);
  for(const [kind,id] of Object.entries(modes)){
    const allowed=kind==="tasks"?mode!=="guest":["pro","ultra","inspection"].includes(mode)||mode===kind&&kind!=="export";
    const item=doc.querySelector('[data-tool="'+id+'"]');
    assert.ok(item,id);
    assert.equal(guide.querySelector('[data-feature="'+id+'"]').dataset.decision,item.dataset.decision,id);
    const click=item.querySelector(kind==="tasks"?'a[href="/calendar?view=tasks"]':".tf-open")?.getAttribute("href");
    assert.equal(click,allowed?pathFor(kind):undefined,mode+" "+kind);
    const screen=await page(click??pathFor(kind),h);
    assert.equal(screen.querySelector(".cal").dataset.decision,item.dataset.decision);
    assert.equal(!!screen.querySelector('[data-planner="'+kind+'"]'),allowed);
    if(mode==="guest")assert.ok(screen.querySelector('.cal a[href="/signin-with-chatgpt?return_to='+encodeURIComponent(pathFor(kind))+'"]'));
    const r=await request(route(kind),h);
    assert.equal(r.status,allowed?200:mode==="guest"?401:403,mode+" "+kind);
    assert.match(r.headers.get("cache-control"),/no-store/);
    const {data}=await r.json();
    if(allowed){
      assert.equal(data.simulation,mode==="inspection");
      assert.equal(data.today,"2026-12-13");
      assert.equal(!!data.events.length,["agenda","export"].includes(kind));
      assert.equal(!!data.groups.length,kind==="checklists");
      assert.doesNotMatch(JSON.stringify(data),/stage9@|owner_id|subject_marks|user_email/);
      if(mode==="inspection"){
        assert.equal(data.tasks.length+data.records.length+data.pins.length,0);
        await post(h,kind,data,task,403);
      }
    }else{
      assert.equal(data,undefined);
      assert.equal((await request(route(kind),h,task)).status,r.status);
    }
    proof.push({mode,id,product:item.dataset.action,decision:item.dataset.decision,route:pathFor(kind),api:r.status,result:"PASS"});
  }
}
for(const mode of ["guest","free","plus","pro","ultra","expired","agenda","timeline","checklists","export"])
 test("Stage 09 · "+mode+" · Products, tracker guide, five direct routes and API decisions",async t=>{
  clock(t);await journey(await identity(mode,["plus","pro","ultra"].includes(mode)?mode:null),mode);
 });
test("Stage 09 · admin inspection is isolated, with writes and downloads disabled",async t=>{
  clock(t);
  const admin=await identity("staff");
  sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(admin[email]);
  await post(admin,"tasks",await read(admin,"tasks"),task);
  const res=await request("/api/plan-preview",admin,{mode:"inspection"});
  assert.equal(res.status,200);
  const h={...admin,cookie:res.headers.get("set-cookie").split(";")[0]};
  await journey(h,"inspection");
  const ex=await read(h,"export");
  await post(h,"export",ex,{action:"export",selected:[pick(ex.events[0])]},403);
  assert.equal((await read(admin,"tasks")).tasks.length,1);
  save("calendar-access.json",proof);
});
function pick(e){return {key:e.key,stamp:eventStamp(e)};}

function parse(text){
  assert.ok(text.endsWith("END:VCALENDAR\r\n")&&text.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.doesNotMatch(text,/(?<!\r)\n|\r(?!\n)|stage9@|PRIVATE-NOTE|REF-911|Request sample|subject_marks|https?:|ORGANIZER|ATTENDEE|VALARM/i);
  for(const line of text.split("\r\n"))assert.ok(Buffer.byteLength(line)<=75);
  const rows=text.replace(/\r\n[ \t]/g,"").split("\r\n");
  let entry;const output=[];
  for(const line of rows){
    if(line==="BEGIN:VEVENT"){assert.ok(!entry);entry={};continue;}
    if(line==="END:VEVENT"){assert.ok(entry);output.push(entry);entry=null;continue;}
    if(!entry)continue;
    const split=line.indexOf(":"),property=line.slice(0,split);
    assert.ok(split>0&&!Object.hasOwn(entry,property));
    entry[property]=line.slice(split+1).replace(/\\([n,;\\])/g,(_,v)=>v==="n"?"\n":v);
  }
  assert.ok(!entry);return output;
}
const uid=e=>createHash("sha256").update("event:"+e.key).digest("hex")+"@coursecompass.sa";
function compare(text,events,boardRows){
  const entries=parse(text);
  assert.equal(entries.length,events.length);
  assert.equal(new Set(entries.map(x=>x.UID)).size,events.length);
  return events.map(e=>{
    const row=boardRows.find(r=>r.id===e.target);
    assert.ok(row.current&&!row.review&&!row.sourceChanged&&!row.closed);
    const record=row.sources.find(s=>s.source===e.source&&s.checked===e.checked);
    assert.ok(record);
    const at=e.boundary==="Opens"?record.opensAt:record.closesAt;
    const date=e.boundary==="Opens"?record.openingDate:record.closingDate;
    const event=entries.find(x=>x.UID===uid(e));
    assert.ok(event);
    const fields={UID:uid(e),DTSTAMP:"20261213T080000Z",TRANSP:"TRANSPARENT",
      SUMMARY:[e.boundary,row.title,row.provider,row.intake].join(" · "),
      DESCRIPTION:[row.category,row.applicant,row.campus,row.term,at?"Timed deadline":"Time not stated","Source checked "+record.checked].filter(Boolean).join(" · ")};
    if(at)fields.DTSTART=new Date(at).toISOString().slice(0,19).replace(/\D/g,"").replace(/^(.{8})/,"$1T")+"Z";
    else{
      fields["DTSTART;VALUE=DATE"]=date.replaceAll("-","");
      fields["DTEND;VALUE=DATE"]=new Date(Date.parse(date)+86400000).toISOString().slice(0,10).replaceAll("-","");
    }
    assert.deepEqual(event,fields);
    return {result:"PASS",source:record.source,providerDate:date,providerInstant:at??null,kind:row.category,boundary:e.boundary,event};
  });
}
test("Stage 09 · export round trip, time precision, duplicate and private data exclusion",async t=>{
  clock(t);
  const h=await identity("exporter","pro");
  await post(h,"tasks",await read(h,"tasks"),{...task,note:"PRIVATE-NOTE REF-911 82% marks"});
  const data=await read(h,"export"),rows=(await board(now)).list;
  assert.equal(data.tasks.length+data.records.length,0);
  const selected=["cc-date-ufs-estate-2027","cc-date-su-waitlist-2027","cc-date-polokwane-2027"].map(target=>data.events.find(e=>e.target===target));
  assert.deepEqual(selected.map(e=>e?.date),["2027-01-15","2027-01-11","2026-12-18"]);
  assert.equal(new Set(selected.map(e=>e.category)).size,3);
  assert.equal(timeText(selected[2]),"16:30 SAST");
  assert.ok(data.events.every(e=>!e.target.endsWith("funza-2")));
  const payload={action:"export",selected:[...selected,selected[0]].map(pick)};
  const res=await post(h,"export",data,payload);
  assert.match(res.headers.get("content-type"),/text\/calendar/);
  assert.match(res.headers.get("cache-control"),/no-store/);
  const text=await res.text(),three=compare(text,selected,rows);
  assert.equal(three[2].event.DTSTART,"20261218T143000Z");
  assert.equal(three[0].event["DTEND;VALUE=DATE"],"20270116");
  assert.equal(await (await post(h,"export",data,payload)).text(),text);
  const full=await (await post(h,"export",data,{action:"export",selected:data.events.map(pick)})).text();
  const all=compare(full,data.events,rows);
  save("selected.ics",text);save("ics-audit.json",{three,all,duplicatesRemoved:true,secondExportIdentical:true});
  await post(h,"export",data,{action:"export",selected:[]},422);
  await post(h,"export",data,{action:"export",selected:[{key:"unknown",stamp:""}]},409);
  await post(h,"export",data,{...payload,note:"private"},422);
  await post(h,"agenda",data,payload,403);
});
test("Stage 09 · changed and withdrawn dates, stale selections, stable UIDs and manual tasks",async t=>{
  clock(t);
  const h=await identity("reschedule","pro"),id="cc-date-polokwane-2027";
  let d=await read(h,"agenda");
  const old=d.events.find(e=>e.target===id);
  await post(h,"agenda",d,{action:"pin",...pick(old)});
  await post(h,"agenda",await read(h,"agenda"),{...task,link:old.key});
  sqlite.exec("SAVEPOINT provider_change");
  try{
    sqlite.prepare("UPDATE content_records SET payload_json=json_set(payload_json,'$.closingDate','2026-12-20','$.closesAt','2026-12-20T16:30:00+02:00') WHERE id=?").run(id);
    d=await read(h,"agenda");
    assert.equal(d.changes[0].prior.date,"2026-12-18");
    assert.equal(d.changes[0].current.date,"2026-12-20");
    const updated=d.changes[0].current;
    await post(h,"export",d,{action:"export",selected:[pick(old)]},409);
    await post(h,"agenda",d,{action:"pin",...pick(old)},409);
    const parsed=parse(await (await post(h,"export",d,{action:"export",selected:[pick(updated)]})).text());
    assert.equal(parsed[0].UID,uid(old));
    assert.equal(parsed[0].DTSTART,"20261220T143000Z");
    await post(h,"agenda",d,{action:"pin",...pick(updated)});
    assert.equal((await read(h,"agenda")).changes.length,0);
    sqlite.prepare("UPDATE content_records SET status='archived',is_active='false' WHERE id=?").run(id);
    d=await read(h,"agenda");
    assert.match(d.changes[0].reason,/Withdrawn/);
    assert.equal(d.tasks[0].note,task.note);
    assert.equal(d.tasks[0].due,task.due);
    assert.ok(!d.events.some(e=>e.target===id));
    await post(h,"export",d,{action:"export",selected:[pick(updated)]},409);
    assert.ok(!(await read(h,"checklists")).groups.some(g=>g.key===id));
    await post(h,"agenda",d,{action:"unpin",key:old.key});
    assert.equal((await read(h,"tasks")).tasks.length,1);
  }finally{sqlite.exec("ROLLBACK TO provider_change; RELEASE provider_change");}
});
test("Stage 09 · date-only, local midnight, SAST and explicit offset cutoffs",()=>{
  const row={id:"example",category:"course",title:"Example",provider:"Example",applicant:"New",source:"https://example.test/official",
    checked:"2026-12-13",intake:2027,openingDate:"2026-12-10",closingDate:"2026-12-18"};
  const events=(patch,instant)=>makeEvents(reconcile([evidence.parse({...row,...patch})],new Date(instant)),new Date(instant));
  const at={closesAt:"2026-12-18T16:30:00+02:00"};
  assert.equal(events(at,"2026-12-18T14:29:59Z").length,1);
  assert.equal(events(at,"2026-12-18T14:30:00Z").length,0);
  assert.equal(events({},"2026-12-18T21:59:59Z").length,1);
  assert.equal(events({},"2026-12-18T22:00:00Z").length,0);
  const e=events({timezone:"UTC",closesAt:"2026-12-18T23:00:00Z"},"2026-12-18T22:59:59Z")[0];
  assert.equal(e.date,"2026-12-19");assert.equal(timeText(e),"01:00 SAST");
  assert.deepEqual(events({checked:"2026-08-01"},"2026-12-13T10:00:00Z"),[]);
});

test("Stage 09 · separate accounts, version conflicts, access loss and Free editing",async t=>{
  clock(t);
  const h=await identity("downgrade","pro"),second=await identity("second","pro");
  const d=await read(h,"timeline");
  await post(h,"timeline",d,{...task,follow:"2027-01-03"});
  await post(h,"timeline",d,task,409);
  const after=await read(h,"timeline"),id=after.tasks[0].id;
  assert.equal(after.tasks[0].follow,"2027-01-03");
  assert.equal(disposition(after.tasks[0],d.today),"Overdue");
  assert.equal([task,{...task,priority:"Low"}].reverse().sort(orderTasks)[0].priority,"High");
  assert.equal((await read(second,"timeline")).tasks.length,0);
  assert.equal((await request(route("timeline"),owned(second,d))).status,409);
  await post(second,"timeline",d,task,409);
  await post(second,"timeline",await read(second,"timeline"),{action:"done",id,done:true},422);
  assert.equal((await read(second,"tasks")).tasks.length,0);
  assert.equal((await request(route("timeline"),owned({},d))).status,401);
  const out=await request("/api/v1/me/export",h);
  assert.equal(out.status,200);assert.equal((await out.json()).applicationPlan.tasks[0].id,id);
  sqlite.exec("UPDATE subscription_events SET status='cancelled' WHERE event_id='downgrade'");
  assert.equal((await request(route("agenda"),h)).status,403);
  await post(h,"timeline",after,task,403);
  const free=await read(h,"tasks");
  assert.equal(free.tasks[0].follow,"");assert.deepEqual(free.events,[]);
  await post(h,"tasks",free,{...task,follow:"2027-01-04"},403);
  await post(h,"tasks",free,{...task,id,title:"Edited on Free",priority:"Low"});
  await post(h,"tasks",await read(h,"tasks"),{action:"done",id,done:true});
  const completed=await read(h,"tasks");
  assert.equal(disposition(completed.tasks[0],completed.today),"Complete");
  assert.equal(completed.tasks[0].title,"Edited on Free");
  await post(h,"tasks",completed,{...task,title:"New on Free"});
  sqlite.exec("UPDATE subscription_events SET status='active' WHERE event_id='downgrade'");
  const restored=await read(h,"timeline");
  assert.equal(restored.tasks.length,2);assert.equal(restored.tasks.find(x=>x.id===id).follow,"2027-01-03");
});
const change=(path,h,method,body)=>worker.fetch(new Request(origin+path,{method,headers:{...h,origin,"Content-Type":"application/json"},body:JSON.stringify(body)}),
  {ASSETS:{fetch:async()=>new Response("missing",{status:404})}},{waitUntil(){},passThroughOnException(){}});
test("Stage 09 · course, funding and guided tracker links, source-linked missing items, no submission",async t=>{
  clock(t);
  const h=await identity("tracking");
  const course=await request("/api/v1/me/applications",h,{institutionId:"nwu",programmeId:"cc-nwu-potchefstroom-chemical-contact-2027",status:"considering"});
  assert.equal(course.status,201);
  const aid=await request("/api/v1/me/funding-applications",h,{fundingId:"cc-funding-dsac",windowId:"dsac-1"});
  assert.equal(aid.status,201);
  sqlite.prepare("UPDATE funding_applications SET reference='REF-911',notes='PRIVATE-NOTE' WHERE user_email=?").run(h[email]);
  const profile={givenNames:"Synthetic Render",surname:"Learner",dateOfBirth:"1998-04-12",ageGroup:"adult",citizenship:"South African",identityType:"provide_at_source",contactEmail:"synthetic@example.test",mobile:"+27820000000",addressLine:"Synthetic address",city:"Test city",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",previousStudy:"none",consentToStore:true};
  assert.equal((await change("/api/v1/me/application-profile",h,"PUT",{profile,complete:true})).status,200);
  const portal=await request("/api/v1/me/guided-applications",h,{type:"institution",id:"wits",action:"open",acknowledged:true});
  assert.equal(portal.status,200);
  assert.equal((await portal.json()).data.submittedToProvider,false);
  const free=await read(h,"tasks");
  assert.deepEqual(free.records.map(x=>x.kind).sort(),["Course","Funding","Guided"]);
  assert.doesNotMatch(JSON.stringify(free),/PRIVATE-NOTE|REF-911|Synthetic Render|submitted/);
  await post(h,"tasks",free,{...task,link:free.records[0].id});
  await identity("tracking","pro");
  const d=await read(h,"checklists");
  const a=d.groups.find(g=>g.key==="cc-date-ufs-estate-2027"),b=d.groups.find(g=>g.key==="cc-date-ufs-investment-2027");
  assert.ok(a&&b&&d.groups.find(g=>g.key==="cc-date-polokwane-2027"));
  assert.ok(d.groups.every(g=>g.items.every(i=>!i.done&&i.source.startsWith("https://")&&i.checked)));
  save("checklists.json",d.groups.map(g=>({provider:g.provider,intake:g.intake,title:g.name,applicant:g.applicant,items:g.items.map(({label,conditional,source,checked})=>({label,conditional,source,checked}))})));
  const required=a.items.filter(i=>!i.conditional);
  assert.equal(required.length,3);
  for(const i of required.slice(0,-1))await post(h,"checklists",await read(h,"checklists"),{action:"check",key:i.key,done:true});
  const check=await read(h,"checklists");
  const left=check.groups.find(g=>g.key===a.key).items.filter(i=>!i.conditional&&!i.done);
  assert.deepEqual(left.map(i=>i.label),["Certified academic transcripts"]);
  assert.ok(check.groups.find(g=>g.key===b.key).items.every(i=>!i.done));
  await post(h,"checklists",check,{action:"check",key:"made-up",done:true},409);
  await post(h,"checklists",check,{action:"check",key:left[0].key,done:true});
  const after=await read(h,"timeline");
  assert.equal(after.records.find(x=>x.kind==="Guided").status,"portal opened");
  assert.deepEqual(after.records,free.records);
  assert.equal(after.tasks[0].link,free.records[0].id);
  assert.ok((await read(h,"agenda")).events.some(e=>after.records.some(r=>r.target===e.target)));
});
test("Stage 09 · empty results, invalid inputs, recoverable storage fault, deletion, motion and focus styles",async t=>{
  clock(t);
  const h=await identity("storage");
  const d=await read(h,"tasks");
  assert.deepEqual(d.tasks,[]);assert.deepEqual(d.records,[]);
  assert.equal((await request(route("invalid"),h)).status,404);
  await post(h,"tasks",d,{...task,due:"2027-02-29"},422);
  await post(h,"tasks",d,{...task,link:"others-task"},422);
  const prepare=db.prepare;
  try{
    db.prepare=(sql,...args)=>{if(sql.includes("FROM application_plans"))throw Error("unavailable");return prepare(sql,...args);};
    assert.equal((await request(route("tasks"),h)).status,503);
  }finally{db.prepare=prepare;}
  await post(h,"tasks",await read(h,"tasks"),task);
  assert.equal((await read(h,"tasks")).tasks.length,1);
  const account=sqlite.prepare("SELECT id FROM user_accounts WHERE email=?").get(h[email]);
  const deleted=await change("/api/v1/me",h,"DELETE",{confirm:"DELETE MY ACCOUNT"});
  assert.equal(deleted.status,200);
  assert.ok(!sqlite.prepare("SELECT * FROM application_plans WHERE owner_id=?").get(account.id));
  const css=readFileSync("app/calendar/calendar.css","utf8");
  assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/animation:none!important/);assert.match(css,/focus-visible/);assert.match(css,/\.cal \.cal-grid button\{white-space:nowrap/);
});
