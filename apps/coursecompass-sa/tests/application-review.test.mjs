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
const write=(file,d)=>{if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/"+file,JSON.stringify(d,null,2));};
async function user(name,plan="free"){
 if(name==="guest")return {};
 const h={[email]:name+"-eleven@example.test"};
 const id=(await(await request("/api/v1/me",h)).json()).data.user.id;
 if(plan!=="free")sqlite.prepare("INSERT OR IGNORE INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,?,'active','2026-12-13','eleven')").run(name,id,plan);
 return h;
}
import {PDFDocument} from "pdf-lib";
env.COURSECOMPASS_PROFILE_KEY=Buffer.alloc(32,7).toString("base64");
const tools={
 application_readiness_check:["/applications/assistant?view=readiness","/api/v1/me/application-review?view=readiness"],
 reusable_preparation_packs:["/applications/assistant","/api/v1/me/application-companion"],
 editable_pdf_drafts:["/applications/assistant?view=pdf","/api/v1/me/application-review?view=pdf&id="],
 comparison_pack:["/compare/report","/api/v1/me/comparison-report"],
};
const companion=tools.reusable_preparation_packs[1],review="/api/v1/me/application-review?view=",proof=[];
const selection={type:"institution",id:"wits"},plan={action:"plan",selection,choices:[],choiceConfirmed:false,resultConfirmed:false,answers:{}};
const profile={givenNames:"Synthetic",surname:"Tester",dateOfBirth:"1998-04-12",ageGroup:"adult",citizenship:"South African",identityType:"provide_at_source",contactEmail:"never-export@example.test",mobile:"+27820000000",addressLine:"Private Street",city:"Test town",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",previousStudy:"none",consentToStore:true};
async function save(h,p=profile,complete=true){
 const r=await worker.fetch(new Request(origin+"/api/v1/me/application-profile",{method:"PUT",headers:{...h,origin,"Content-Type":"application/json"},body:JSON.stringify({profile:p,complete})}),{ASSETS:{}},{waitUntil(){}});
 assert.equal(r.status,200);
}
const payload=async r=>{const b=await r.json();assert.equal(r.status,200,JSON.stringify(b.error));return b.data;};
function scoped(t){sqlite.exec("SAVEPOINT draft");t.after(()=>sqlite.exec("ROLLBACK TO draft; RELEASE draft"));}
async function journey(h,mode){
 const doc=await page("/product?goal=apply&q=applications",h);
 assert.ok(doc.querySelector('a[href="/applications/simulation?kind=course"]'));
 assert.match(doc.textContent,/River College/);
 let demo="";
 if(!["guest","inspection"].includes(mode)){
  demo=(await payload(await request(companion,h,{action:"simulation",kind:"course"}))).id;
  await save(h);
 }
 for(const [id,[route,api]] of Object.entries(tools)){
  const eligible=["ultra","inspection",id].includes(mode);
  const row=doc.querySelector('[data-tool="'+id+'"]');
  assert.ok(row,id);
  const launch=row.querySelector(".tf-open")?.getAttribute("href");
  assert.equal(launch,eligible?route:undefined,mode+id);
  const screen=await request(launch??route,h);
  if(mode!=="guest"||id==="comparison_pack")assert.equal(screen.status,200);
  else assert.ok([200,307].includes(screen.status));
  const decision=await request("/api/v1/me/features/"+id,h);
  assert.equal(decision.status,eligible?200:mode==="guest"?401:403,mode+id);
  const r=id==="reusable_preparation_packs"?await request(api,h,plan):await request(api+(id==="editable_pdf_drafts"?demo:""),h);
  assert.equal(r.status,mode==="inspection"&&id==="reusable_preparation_packs"?403:decision.status,mode+id);
  assert.match(r.headers.get("cache-control"),/no-store/);
  if(r.ok){
    const d=await payload(r);
    if(mode==="inspection"){assert.equal(d.simulation,true);assert.ok(!d.values&&!d.stamp);}
    else if(id==="reusable_preparation_packs"){
      const check=await payload(await request(review+"pack&id="+d.id,h));assert.equal(check.values.givenNames,"Synthetic");
    }else if(id==="comparison_pack")assert.ok(d.entries.length>=2);
    else if(id==="editable_pdf_drafts")assert.equal(d.values.givenNames,"Demo");
    else assert.ok(d.result[0].complete.length);
  }
  proof.push({mode,id,route,decision:row.dataset.decision,api:r.status,result:"PASS"});
 }
}
for(const mode of ["guest","free","plus","pro","ultra","expired",...Object.keys(tools)])test("Stage 11 · Products and direct actions · "+mode,async t=>{
 scoped(t);
 const h=await user(mode,["plus","pro","ultra"].includes(mode)?mode:mode==="comparison_pack"?"plus":"free");
 if(mode==="expired"||Object.hasOwn(tools,mode))sqlite.prepare("INSERT INTO feature_grants(id,owner_id,feature,plan,expires_at,source) SELECT ?,id,?,?,?,'fixture' FROM user_accounts WHERE email=?").run(mode,mode==="expired"?null:mode,mode==="expired"?"ultra":null,mode==="expired"?"2001-01-01":null,h[email]);
 await journey(h,mode);
});
test("Stage 11 · inspection stays read-only without owner data",async t=>{
 scoped(t);const h=await user("staff");sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(h[email]);
 const preview=await request("/api/plan-preview",h,{mode:"inspection"});
 const sim={...h,cookie:preview.headers.get("set-cookie").split(";")[0]};
 await journey(sim,"inspection");
 assert.equal(sqlite.prepare("SELECT count(*) n FROM companion_plans").get().n,0);
 write("review-access.json",proof);
});
test("Stage 11 · missing mandatory surname, incomplete guide, changed profile, consent and revocation",async t=>{
 scoped(t);
 const h=await user("owner","ultra"),other=await user("other","ultra");
 await save(h,{...profile,surname:""},false);
 const status=async()=>payload(await request(review+"readiness",h));
 assert.match((await status()).result[0].missing.join(),/Surname/);
 assert.equal((await request(companion,h,plan)).status,409);
 await save(h);
 const guide=await payload(await request("/api/v1/me/guided-applications",h,{...selection,action:"prepare"}));
 assert.equal(guide.submittedToProvider,false);
 const {id}=await payload(await request(companion,h,plan));
 const out=await status();
 assert.match(out.result.at(-1).confirm.join(),/unknown/);
 assert.match(out.result[1].missing.join(),/programme/);
 assert.doesNotMatch(JSON.stringify(out),/never-export|Private Street|Synthetic/);
 const pdf=review+"pdf&id="+id;
 assert.equal((await request(pdf,other)).status,404);
 assert.equal((await payload(await request(pdf,h))).values.surname,"Tester");
 assert.equal((await payload(await request(companion,h))).plans[0].snapshot,null);
 await save(h,{...profile,surname:"Different"});
 assert.equal((await request(pdf,h)).status,409);
 assert.match((await status()).result[1].missing.join(),/Profile changed/);
 const fresh=await payload(await request(companion,h,plan));
 assert.equal((await payload(await request(review+"pack&id="+fresh.id,h))).values.surname,"Different");
 sqlite.exec("UPDATE learner_application_profiles SET consent_version='revoked'");
 assert.equal((await request(review+"pdf&id="+fresh.id,h)).status,409);
 assert.equal((await request(companion,h,plan)).status,409);
 await payload(await request(companion,h,{action:"revoke",kind:"plan",id}));
 assert.equal((await request(pdf,h)).status,404);
 write("readiness.json",out);
});
test("Stage 11 · local editable PDF, unsupported scan, password flag, protected fields and recovery",async()=>{
 const {checkTemplate,fillPdf}=load("lib/applications/assisted/pdf.ts");
 const doc=await PDFDocument.create(),p=doc.addPage();
 p.drawText("Scan fixture");await assert.rejects(checkTemplate(await doc.save()),/scan/);
 const form=doc.getForm();
 form.createTextField("Name").addToPage(p);form.createTextField("Surname").addToPage(p);
 form.createTextField("Signature");form.createTextField("Password");form.createCheckBox("Confirm");
 form.createTextField("Existing").setText("Keep");form.createDropdown("Campus").addOptions(["North","South"]);
 const bytes=await doc.save();
 const result=await checkTemplate(bytes);
 assert.equal(result.skipped,4);
 const filled=await PDFDocument.load(await fillPdf(bytes,{Name:"Fictional",Campus:"South"})),f=filled.getForm();
 assert.equal(f.getTextField("Name").getText(),"Fictional");
 assert.equal(f.getTextField("Surname").getText(),undefined);
 assert.equal(f.getTextField("Existing").getText(),"Keep");
 assert.deepEqual(f.getDropdown("Campus").getSelected(),["South"]);
 for(const input of [{Signature:"No"},{Existing:"Overwrite"},{Campus:"East"}])await assert.rejects(fillPdf(bytes,input));
 const encrypted=await PDFDocument.create();encrypted.addPage();encrypted.context.trailerInfo.Encrypt=encrypted.context.register(encrypted.context.obj({Filter:"Standard"}));
 await assert.rejects(checkTemplate(await encrypted.save({useObjectStreams:false})),/password-protected/);
 const src=readFileSync("app/applications/assistant/PdfPreparation.tsx","utf8");
 assert.doesNotMatch(src,/fetch\(|XMLHttpRequest|FormData|sendBeacon|\/resources/);
 assert.match(src,/await recheck\(\)/);
 assert.match(src,/file.arrayBuffer\(\)/);
 for(const f of ["app/compare/report/report.css","app/applications/assistant/review.css"]){
  const css=readFileSync(f,"utf8");assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/focus-visible/);
 }
});
test("Stage 11 · printable export, redaction, fee assumptions, links, missing comparisons and recovery",async t=>{
 scoped(t);const h=await user("report","ultra");
 const api=tools.comparison_pack[1],src=await payload(await request(api,h));
 const {defaults,project,renderReport}=load("lib/catalogue/report.ts");
 const rows=src.entries.slice(0,2).map((entry,i)=>({entry:{...entry,campus:"Hidden campus "+i,email:"never-export@example.test"},input:{tuition:"60000",other:"30000",aid:i?"70000":"40000"}}));
 const result=project(rows,defaults,src.date),html=renderReport(result);
 assert.match(html,/R90,000/);assert.match(html,/R50,000/);assert.match(html,/R30,000/);
 assert.equal(result.cards[1].lines.find(l=>l.label==="Annual funding gap").text,"R30,000");
 assert.match(html,/DRAFT/);assert.ok(html.includes(src.date));assert.match(html,/@media print/);
 assert.doesNotMatch(html,/never-export/);
 const doc=parseHTML(html).document;
 assert.ok(doc.querySelectorAll("a").length>=2);
 for(const a of doc.querySelectorAll("a"))assert.ok(rows.some(r=>r.entry.refs.some(s=>s.url===a.getAttribute("href"))));
 const reduced=renderReport(project(rows,["gap"],src.date));
 assert.doesNotMatch(reduced,/R90,000|R60,000|R40,000|Hidden campus|never-export|https:|href=/);
 assert.match(reduced,/R50,000/);
 assert.throws(()=>project([],defaults,src.date));assert.throws(()=>project(rows,[],src.date));
 assert.throws(()=>project([rows[0],rows[0]],defaults,src.date));
 if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/sample-redacted.html",reduced);
 rows[0].input.other="";assert.match(renderReport(project(rows,defaults,src.date)),/Incomplete/);
 rows[1].input.aid="-50";assert.throws(()=>project(rows,defaults,src.date));
 sqlite.exec("SAVEPOINT upstream; DROP TABLE funding_source_checks");
 const fail=await request(api,h);assert.equal(fail.status,503);
 assert.doesNotMatch(await fail.text(),/never-export|SELECT|funding_source_checks/);
 sqlite.exec("ROLLBACK TO upstream;RELEASE upstream");
 assert.equal((await request(api,h)).status,200);
});
