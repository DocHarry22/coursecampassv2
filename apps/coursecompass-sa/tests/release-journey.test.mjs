import {call,read,user,uid,site,worker,sqlite,db} from "./assistance-fixture.mjs";
import {catalogueFixture} from "./catalogue-fixture.mjs";
import {parseHTML} from "linkedom";
import {writeFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
const {load}=catalogueFixture();
const id="cc-nwu-potchefstroom-chemical-contact-2027";
const subjects=["home-language","first-additional-language","mathematics","life-orientation","physical-sciences","geography","information-technology"]
  .map((subjectId,i)=>({subjectId,mark:65+i}));
const log=[];
function step(check,expected,observed){log.push({check,expected,observed,result:"PASS"});}
async function page(path,h={}){
 const response=await call(path,h);
 assert.equal(response.status,200,path);
 assert.match(response.headers.get("cache-control")||"",/no-store/);
 return parseHTML(await response.text()).document;
}
const view=(d,id)=>d.querySelector('[data-tool="'+id+'"]');
const data=async(p,h={},body,status=200)=>read(await call("/api/v1/"+p,h,body),status);
test("release journey · complete, incomplete, no match, delay, return, grant and downgrade",async()=>{
 const guest=await page("/product");
 for(const t of ["aps_calculator","course_catalogue","study_pack","funding_directory","published_fee_estimates"]){
   const item=view(guest,t);
   assert.equal(item.dataset.action,"open");
   assert.ok((await page(item.querySelector(".tf-open").getAttribute("href"))).querySelector("main"));
 }
 step("Guest discovery","Reach all five public entry points without signing in","Products opened APS, courses, the study pack, funding and fee routes.");
 for(const marks of [subjects,subjects.slice(0,2)]){
   const complete=marks.length===7;
   const score=await data("aps/calculate",{},{subjects:marks});
   assert.equal(score.includedSubjectCount,complete?6:2);
   assert.equal(score.requiredSubjectCount,6);
   const details=await data("catalogue/programmes?q=chemical&institution=nwu");
   assert.equal(details.offerings[0].id,id);
   const fit=await data("eligibility/check",{},{offeringId:id,subjects:marks,qualificationSystem:"NSC",bachelorsEntry:true});
   assert.equal(fit.admissionGuaranteed,false);
   assert.equal(fit.status,complete?"minimums_not_met":"more_information_needed");
   if(!complete){assert.ok(fit.missingInformation.length);assert.equal(fit.scoreComplete,false);}
   step(complete?"Full marks":"Missing marks","Separate demonstration APS and course-specific rules. No guarantee.",
     score.includedSubjectCount+"/6 counted. "+(complete?"Demo APS "+score.score+". ":"Partial. ")+fit.offering.name+" · "+fit.status.replaceAll("_"," ")+".");
   const empty=await data("catalogue/programmes?q=notacoursexyz");
   assert.equal(empty.offerings.length,0);
 }
 assert.equal((await call("/courses/notacoursexyz")).status,404);
 assert.equal((await page("/product?q=notacoursexyz")).querySelectorAll("[data-tool]").length,49); // Unrecognised text stays client-only.
 assert.ok((await page("/courses")).querySelector("main"));
 step("No published match","No invented offering or application destination","Empty catalogue search for both runs. A missing detail returned 404. The unfiltered catalogue reopened.");
 const h=await user("learner14");
 const hidden="BrightOtterQA";
 const profile={givenNames:hidden,surname:"Example",dateOfBirth:"1998-05-15",ageGroup:"adult",citizenship:"South African",identityType:"provide_at_source",contactEmail:"learner14@example.test",mobile:"+27820000000",addressLine:"Synthetic test street",city:"Test town",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",previousStudy:"none",consentToStore:true};
 const put=await worker.fetch(new Request(site+"/api/v1/me/application-profile",{method:"PUT",headers:{...h,origin:site,"Content-Type":"application/json"},body:JSON.stringify({profile,complete:true})}),{ASSETS:{}},{waitUntil(){}});
 assert.equal(put.status,200);
 await data("me/profiles",h,{subjects,grade:"Grade 12",examStage:"Final NSC results",label:"Synthetic"},201);
 assert.equal((await call("/api/v1/scenarios/routes",h)).status,403);
 const base=await page("/product",h);
 assert.equal(view(base,"pathway_alternatives").dataset.action,"locked");
 sqlite.prepare("INSERT INTO feature_grants(id,owner_id,plan,source) VALUES('stage14',?,'plus','test')").run(uid(h));
 const fresh=await page("/product",h);
 const direct=view(fresh,"pathway_alternatives").querySelector(".tf-open").getAttribute("href");
 assert.equal(direct,"/scenarios/routes");
 await page(direct,h);
 const {selected}=await data("scenarios/routes",h);
 const alternatives=load("lib/catalogue/scenarios.ts").alternativeRoutes;
 for(const marks of [subjects,subjects.slice(0,2)]){
   const options=alternatives(selected,id,{subjects:marks,qualificationSystem:"NSC",bachelorsEntry:true});
   assert.ok(options.length);
   assert.ok(options.every(x=>x.selection.offering.id!==id));
   assert.equal(alternatives(selected,"notacoursexyz",null).length,0);
   step("Alternative · "+marks.length+" marks","Free locked. A valid Plus benefit returns published alternatives only.",
     options.length+" options including "+options[0].selection.offering.name+". Unknown reference returned none.");
 }
 const pack=await page("/resources/study-pack?grade=Grade+12&subject=Mathematics&paper=2&language=English&session=November+2025",h);
 assert.match(pack.querySelector("main").textContent,/Mathematics Paper 2/);
 const assets=pack.querySelectorAll(".resource-asset-list a").length;
 assert.ok(assets>=2);
 step("Study pack","Published selection with assets","Grade 12 Mathematics Paper 2, English, November 2025 · "+assets+" asset links.");
 const course=await page("/courses/"+id,h);
 const offering=(await data("catalogue/programmes?q=chemical&institution=nwu",h)).offerings[0];
 const f=offering.fees;
 assert.equal(f.publishedEstimateCents,7034499);
 assert.match(f.scenario.assumption,/not an approved/);
 assert.match(course.querySelector("main").textContent,/Fees and budgeting/);
 step("Fee evidence","Keep the historic category estimate distinct from a future scenario","NWU Engineering 2026 category estimate R70 344.99. The 2027 uplift remains hypothetical.");
 const offer=await data("funding/matches",h,{profile:{average:68}});
 assert.equal(offer.profileSaved,false);
 const nsfas=offer.matches.find(x=>x.name==="NSFAS bursary");
 assert.ok(nsfas);
 step("Funding","Display a source-linked option without assuming an award",nsfas.name+" · "+nsfas.status.replaceAll("_"," ")+". No matching profile saved.");
 await data("me/applications",h,{institutionId:"nwu",programmeId:id,status:"considering"},201);
 const launch=course.querySelector('a[href^="/api/v1/applications/open"]').getAttribute("href");
 const handoff=await call(launch,h);
 assert.ok([303,307,302].includes(handoff.status));
 const guide=new URL(handoff.headers.get("location"),site);
 assert.equal(guide.origin,site);
 assert.match(guide.pathname,/^\/apply/);
 const type={type:"course",id};
 await data("me/guided-applications",h,{...type,action:"prepare"});
 assert.equal((await call("/api/v1/me/guided-applications",h,{...type,action:"open"})).status,422);
 const open=await data("me/guided-applications",h,{...type,action:"open",acknowledged:true});
 assert.equal(open.profileTransferred,false);assert.equal(open.submittedToProvider,false);
 assert.equal(open.record.reportedSubmittedAt,null);
 assert.match(new URL(open.url).hostname,/(^|\.)nwu\.ac\.za$/);
 step("Saved application and handoff","Require confirmation and stop before any transmission","Tracker saved. Missing confirmation returned 422. Confirmed response named "+new URL(open.url).hostname+". No outbound request, profile transfer or submission.");
 sqlite.exec("UPDATE feature_grants SET revoked_at='2026-01-01' WHERE id='stage14'");
 assert.equal((await call("/api/v1/scenarios/routes",h)).status,403);
 assert.equal(view(fresh,"pathway_alternatives").dataset.action,"open");
 assert.equal(view(await page("/product",h),"pathway_alternatives").dataset.action,"locked");
 const exportData=await call("/api/v1/me/export",h);
 assert.match(exportData.headers.get("cache-control"),/private.*no-store/);
 const records=await exportData.json();
 assert.equal(records.applications.length,1);assert.equal(records.academicProfiles.length,1);
 assert.equal(records.guidedApplications.length,1);
 assert.equal((await data("aps/calculate",h,{subjects})).score,32);
 assert.equal((await call("/api/v1/me/export")).status,401);
 assert.ok(!(await (await call("/product")).text()).includes(hidden));
 step("Return and downgrade","An older view cannot authorise a new request","Old link remained visible in the captured page. The server denied reuse with 403 and fresh Products locked it. Free APS, one application, one mark profile and guided preparation remained.");
 for(const missing of [false,true]){
   const repeat=await user(missing?"unknown14":"partial14");
   const selection=missing?"notacoursexyz":id;
   const form={...profile,contactEmail:(missing?"unknown":"partial")+"@example.test"};
   const put=await worker.fetch(new Request(site+"/api/v1/me/application-profile",{method:"PUT",headers:{...repeat,origin:site,"Content-Type":"application/json"},body:JSON.stringify({profile:form,complete:true})}),{ASSETS:{}},{waitUntil(){}});
   assert.equal(put.status,200);
   const tools=await page("/product",repeat);
   assert.equal(view(tools,"aps_calculator").dataset.action,"open");
   assert.equal((await data("aps/calculate",repeat,{subjects:subjects.slice(0,2)})).includedSubjectCount,2);
   const found=await data("catalogue/programmes?q="+(missing?"notacoursexyz":"chemical&institution=nwu"),repeat);
   assert.equal(found.offerings.length===0,missing);
   const study=await page("/resources/study-pack?grade=Grade+12&subject=Mathematics&paper=2&language=English&session=November+2025",repeat);
   assert.equal(study.querySelectorAll(".resource-asset-list a").length,assets);
   if(!missing)assert.equal(found.offerings[0].fees.publishedEstimateCents,f.publishedEstimateCents);
   assert.ok((await data("funding/matches",repeat,{profile:{average:68}})).matches.find(x=>x.name===nsfas.name));
   const preparation={type:"course",id:selection};
   if(!missing)await data("me/applications",repeat,{institutionId:"nwu",programmeId:selection,status:"considering"},201);
   const result=await call("/api/v1/me/guided-applications",repeat,{...preparation,action:"prepare"});
   assert.equal(result.status,missing?404:200);
   const follow=await call("/api/v1/me/guided-applications",repeat,{...preparation,action:"open",acknowledged:true});
   assert.equal(follow.status,missing?404:200);
   if(!missing){
     const payload=await read(follow);
     assert.equal(payload.submittedToProvider,false);
     assert.equal(payload.profileTransferred,false);
   }
   const records=await (await call("/api/v1/me/export",repeat)).json();
   assert.equal(records.guidedApplications.length,missing?0:1);
   assert.equal(records.applications.length,missing?0:1);
   step(missing?"Repeat · no published route":"Repeat · two marks","Preserve independent study and funding. Only use a published handoff.",missing?"No course fee inferred. Pack and funding available. Both preparation and opening returned 404, zero records.":"Pack, historic estimate and funding still available. Preparation saved and manual link returned. No submission.");
 }
 const orig=db.prepare;
 let delayed=false;
 db.prepare=(sql)=>{
   const result=orig(sql);
   if(delayed||!/^\s*SELECT/i.test(sql))return result;
   const delay=statement=>{
     for(const verb of ["first","all"]){
       const run=statement[verb];
       statement[verb]=async(...args)=>{
         if(!delayed){delayed=true;await new Promise(resolve=>setTimeout(resolve,300));}
         return run(...args);
       };
     }
     return statement;
   };
   const bind=result.bind;
   result.bind=(...args)=>delay(bind(...args));
   return delay(result);
 };
 try{
   const start=performance.now();
   const response=await page("/product",h);
   const ms=Math.round(performance.now()-start);
   assert.ok(delayed&&ms>=295);
   assert.equal(view(response,"pathway_alternatives").dataset.action,"locked");
   assert.equal(view(response,"aps_calculator").dataset.action,"open");
   step("Slow response","Delayed read retains accurate permissions","Injected 300 ms database delay. Response took "+ms+" ms. Free APS open, Plus alternatives locked.");
 }finally{db.prepare=orig;}
 if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/journey.json",JSON.stringify(log,null,2));
});
