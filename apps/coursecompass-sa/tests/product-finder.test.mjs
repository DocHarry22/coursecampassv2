import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { parseHTML } from "linkedom";
import { env } from "./cloudflare-workers-mock.mjs";
import { catalogueFixture } from "./catalogue-fixture.mjs";
import {candidate as expected,reviewed} from "./reviewed-plans.mjs";

const fixture = catalogueFixture();
env.DB = fixture.db;
env.COURSECOMPASS_PROFILE_KEY = Buffer.alloc(32, 7).toString("base64");
const { sqlite, load } = fixture;
let worker;
const origin = "http://localhost";
const emailHeader = "oai-authenticated-user-email";
async function get(path, headers = {}, data, method = "POST") {
  worker ??= (await import("../dist/server/index.js")).default;
  return worker.fetch(
  new Request(new URL(path, origin), data === undefined ? { headers } : {
    method, headers: { ...headers, "content-type": "application/json", origin }, body: JSON.stringify(data),
  }), { ASSETS: { fetch: async () => new Response("missing", {status: 404}) } },
  { waitUntil() {}, passThroughOnException() {} },
);
}
async function page(path, headers) {
  const response = await get(path, headers);
  assert.equal(response.status, 200, path);
  if (headers?.[emailHeader]) assert.match(response.headers.get("cache-control") ?? "", /private.*no-store/);
  const html = await response.text();
  const { document } = parseHTML(html);
  assert.ok(document.querySelector("main"), path);
  return document;
}
async function post(path, headers, input, status = 200, method) {
  const response = await get(path, headers, input, method);
  const body = await response.json();
  assert.equal(response.status, status, path + " " + (body.error?.code ?? ""));
  return body.data;
}
const privateIds = new Set("academic_profile saved_choices private_application_profile guided_application manual_application_tracker funding_watch account_data_controls source_corrections".split(" "));
const tiers = ["free", "plus", "pro", "ultra"];
const paths = {
  shortlist_change_monitor:"/alerts?view=shortlist",
  personalised_reminders:"/alerts?view=reminders",
  saved_search_updates:"/alerts?view=searches",
  change_digest:"/alerts?view=digest",
  personal_deadline_calendar:"/calendar",
  provider_document_checklists:"/calendar?view=checklists",
  application_timeline:"/calendar?view=timeline",
  calendar_export:"/calendar?view=export",
  funding_comparison:"/funding/plan/funding",
  total_cost_comparison:"/funding/plan/costs",
  residence_comparison:"/funding/plan/residence",
  course_comparison:"/compare/courses",intake_comparison:"/compare/intakes",
  subject_scenarios:"/scenarios/marks",pathway_alternatives:"/scenarios/routes",planning_scenarios:"/scenarios/plans",
  course_catalogue: "/courses", institution_directory: "/institutions", career_explorer: "/careers",
  career_interest_match: "/career-matcher", learner_guides: "/guides", resource_library: "/resources", study_pack: "/resources/study-pack", aps_calculator: "/aps-calculator",
  individual_course_fit: "/courses", indicative_course_matches: "/aps-calculator", academic_profile: "/aps-calculator",
  funding_directory: "/bursaries", individual_funding_fit: "/bursaries", published_fee_estimates: "/courses",
  funding_gap_estimate: "/funding/plan", official_deadlines: "/application-deadlines", official_apply: "/courses",
  saved_choices: "/dashboard?view=saved", private_application_profile: "/application-profile",
  guided_application: "/applications", manual_application_tracker: "/dashboard?view=applications",
  funding_watch: "/bursaries", practice_application: "/applications/simulation?kind=course",
  shared_study_plan:"/sharing/create", account_data_controls: "/account/plan#privacy", source_corrections: "/corrections",
  reusable_preparation_packs: "/applications/assistant", editable_pdf_drafts: "/applications/assistant?view=pdf",
  application_readiness_check:"/applications/assistant?view=readiness", comparison_pack:"/compare/report",
  paired_application_companion: "/applications/assistant?view=pair", mobile_application_companion:"/applications/assistant?view=mobile",
};
const row = (doc, id) => doc.querySelector('[data-tool="' + id + '"]');
const href = element => element?.getAttribute("href");
const result = (doc, id) => row(doc, id)?.getAttribute("data-action");
const finder = load("app/product/finder.ts");
const summary = [];
const subjects = ["home-language","first-additional-language","mathematics","life-orientation","physical-sciences","geography","information-technology"]
  .map((subjectId,i) => ({subjectId,mark:65+i}));
const matches = { subjects, interestAnswers: ["mathematics","laboratory","water","hands-on"].map(questionId => ({questionId, score:4})), preferences:{studyRoutes:["university"]} };
const selection = {type:"institution",id:"wits"};
const companion = "/api/v1/me/application-companion";
const demoPair = () => ({action:"pair",deviceId:crypto.randomUUID(),deviceKey:"a".repeat(64),name:"Synthetic helper",consent:true});
const pack = {action:"plan",selection,choices:[],choiceConfirmed:false,resultConfirmed:false,answers:{}};
const pilot = "cc-nwu-potchefstroom-chemical-contact-2027";
const progress = {institutionId:"nwu",programmeId:pilot,status:"considering"};
const profile = {givenNames:"Synthetic",surname:"Finder",dateOfBirth:"1998-04-12",ageGroup:"adult",citizenship:"South African",identityType:"provide_at_source",contactEmail:"finder@example.test",mobile:"+27820000000",addressLine:"Synthetic address",city:"Test city",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",previousStudy:"none",consentToStore:true};

test("finder covers every ID once and shares only public filter vocabulary", async () => {
  const ids = finder.groups.flatMap(group => group.ids);
  assert.equal(ids.length, reviewed.size);
  assert.deepEqual(ids.sort(), Object.keys(expected).sort());
  for (const q of ["70", "maths 67", "name@example.test", "an unknown name", "John", "0830012345", "https://outside.invalid"]) {
    assert.equal(finder.finderUrl({...finder.clear, q, goal:"apply",plan:"email", status:"__proto__"}), "/product?goal=apply");
  }
  const canonical = await get("/products?q=past+papers&plan=free&returnTo=outside");
  assert.equal(canonical.status, 308);
  assert.equal(new URL(canonical.headers.get("location"), origin).href, origin + "/product?q=past+papers&plan=free");
  const doc = await page("/product");
  assert.equal(doc.querySelector(".tf h1").textContent,"What do you want to do today?");
  assert.ok(doc.querySelector('footer a[href="/product"]'));
  assert.equal(doc.querySelectorAll(".tf-grid article").length,24);
  for (const [q, id] of [["aps","aps_calculator"],["admission points","aps_calculator"],["bursary","funding_directory"],["matric","resource_library"],["past papers","resource_library"],["what if","subject_scenarios"],["backup plan","planning_scenarios"],["alternative","pathway_alternatives"]]) {
    const found = await page(finder.finderUrl({...finder.clear,q}));
    assert.ok(row(found,id), q);
    assert.ok(found.querySelectorAll("[data-tool]").length < reviewed.size, q);
    if (q==="past papers") assert.equal(found.querySelectorAll("[data-tool]").length, 1);
  }
  const planned = await page("/product?plan=plus&status=planned");
  assert.equal(planned.querySelectorAll("[data-tool]").length,0);
  assert.equal(planned.querySelectorAll(".tf-grid a,.tf-grid button").length,0);
  const none = await page("/product?goal=funding&plan=plus&status=preview");
  assert.match(none.querySelector(".tf-empty").textContent,/No matching tools.*Show all tools/);
  const {toolAction} = load("lib/access/tool-actions.ts");
  const actions = Object.fromEntries(ids.map(id => [id,toolAction({signedIn:false,plan:"free",benefits:[]},id)]));
  assert.equal(finder.visibleGroups({...finder.clear,q:"zzzznomatch"},actions).length,0);
  assert.equal(finder.visibleGroups(finder.clear,actions).length,24);
  for (const view of ["saved", "applications"]) {
    const path="/dashboard?view="+view;
    const guest=await get(path);
    assert.equal(guest.status,307);
    assert.equal(new URL(guest.headers.get("location"), origin).searchParams.get("return_to"), path);
  }
  const invalid = await get("/dashboard?view=outside&email=abc",{"x-cc-dashboard-view":"saved"});
  assert.equal(new URL(invalid.headers.get("location"), origin).searchParams.get("return_to"), "/dashboard");
  const old = await get("/deadlines");
  assert.equal(new URL(old.headers.get("location"), origin).pathname,"/application-deadlines");
});

for (const mode of ["guest",...tiers]) test(mode + " · 49 rendered tasks vs Pricing and direct access, tool operations",async()=>{
  const guest = mode==="guest";
  const headers = guest ? {} : {[emailHeader]:"finder-"+mode+"@example.test"};
  if (!guest) {
    const owner = (await (await get("/api/v1/me",headers)).json()).data.user.id;
    if (mode!=="free") sqlite.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES (?,?,?,'active','2026-12-12','finder')").run("test-"+mode,owner,mode);
  }
  const doc = await page("/product",headers);
  const pricing = await page("/pricing",headers);
  assert.equal(doc.querySelectorAll("[data-tool]").length,reviewed.size);
  assert.equal(doc.querySelectorAll('.tf a[href="/signup"]').length,0);
  assert.equal(!!doc.querySelector('.tf-title a[href="/dashboard"]'),!guest);
  const visited = new Map();
  for (const [guide,expectedLink] of [["how-it-works","/product"],["aps-calculator","/aps-calculator"],["course-matching","/aps-calculator"],["career-guidance","/career-matcher"]]) {
    const rendered=await page("/product/"+guide,headers);
    assert.equal(href(rendered.querySelector("main .button-primary")),expectedLink);
    assert.equal(rendered.querySelectorAll('main a[href="/signup"]').length,0);
    assert.ok(doc.querySelector('.tf a[href="/product/'+guide+'"]'));
  }
  const tracker = await page("/product/application-tracker",headers);
  assert.equal(tracker.querySelectorAll('main a[href="/signup"]').length,0);
  const trackerLink = href(tracker.querySelector("main .button-primary"));
  const quick = [...doc.querySelectorAll(".tf-quick a")].map(a => [a.textContent,href(a)]);
  assert.deepEqual(quick,[["Check my APS","/aps-calculator"],["Find a course","/courses"],["Find funding","/bursaries"],["Find past papers","/resources?collection=past-papers"]]);
  const papers = await page(quick[3][1],headers);
  const first = papers.querySelector(".resource-card h3 a");
  assert.match(href(first),/^\/resources\//);
  assert.ok((await page(href(first), headers)).querySelector("main h1"));
  if (!guest) {
    const firstVisit = await get(trackerLink, headers);
    assert.equal(firstVisit.status,307);
    assert.equal(new URL(firstVisit.headers.get("location"),origin).searchParams.get("returnTo"),paths.manual_application_tracker);
    await post("/api/v1/me/application-profile",headers,{profile,complete:true},200,"PUT");
  }
  for(const [id,[min,status]] of Object.entries(expected)) {
    const item = row(doc,id);
    const price = pricing.querySelector("#feature-"+id);
    const title = item.querySelector("h3").textContent;
    assert.equal(item.getAttribute("data-minimum"),min,id);
    assert.equal(item.getAttribute("data-release"),status,id);
    assert.equal(price.closest(".pricing-feature-groups").id,"features-"+min,id);
    assert.ok(price.querySelector("dt").textContent.startsWith(title),id);
    assert.equal(price.querySelector(".pricing-feature-status").textContent, {available:"Available now",preview:"Preview",planned:"Planned"}[status],id);
    const required = guest && (privateIds.has(id) || min!=="free");
    const action = status==="planned"?"planned":tiers.indexOf(min)>Math.max(0,tiers.indexOf(mode))?"locked":required?"signin":"open";
    assert.equal(result(doc,id),action,id);
    const direct=await get("/api/v1/me/features/"+id, headers);
    assert.equal(direct.status,status==="planned"?403:required?401:action==="locked"?403:200,id);
    const link = href(item.querySelector(".tf-open"));
    if(action==="planned") assert.equal(item.querySelector("a,button"),null,id);
    if(action==="locked") {
      assert.equal(link,undefined);
      if(paths[id]?.startsWith("/alerts")){
        assert.match(item.textContent,/Requires Pro.*Free alternative/);
        assert.ok(item.querySelector(id==="saved_search_updates"?'a[href="/bursaries"]':'a[href="/application-deadlines"]'));
      }else if(paths[id]?.startsWith("/calendar")){
        assert.match(item.textContent,/Requires Pro.*Free alternative/);
        assert.ok(item.querySelector('a[href="/application-deadlines"]'));
      }else if(id==="shared_study_plan"){
        assert.match(item.textContent,/Requires Ultra.*Free alternative/);
        const fallback=guest?"/signin-with-chatgpt?return_to=%2Fdashboard%3Fview%3Dsaved":"/dashboard?view=saved";
        assert.ok(item.querySelector('a[href="'+fallback+'"]'));
      }else if(id==="comparison_pack"){
        assert.match(item.textContent,/Requires Ultra.*Build a free budget/);
        assert.ok(item.querySelector('a[href="/funding/plan"]'));
      }else if(paths[id]?.startsWith("/funding/plan/")){
        assert.match(item.textContent,/Requires Plus.*Build a free budget/);
        assert.ok(item.querySelector('a[href="/funding/plan"]'));
      }else if(id==="course_comparison"||id==="intake_comparison"){
        assert.match(item.textContent,/Requires Plus.*Check one course free/);
        assert.ok(item.querySelector('a[href="/courses"]'));
      }else if(min==="plus"){
        assert.match(item.textContent,/Requires Plus.*Free alternative/);
        const free={subject_scenarios:"/aps-calculator",pathway_alternatives:"/courses",planning_scenarios:guest?"/signin-with-chatgpt?return_to=%2Fdashboard%3Fview%3Dsaved":"/dashboard?view=saved"};
        assert.ok(item.querySelector('a[href="'+free[id]+'"]'),id);
      }else{
        assert.match(item.textContent,/Requires Ultra.*Free alternative/);
        assert.ok(item.querySelector('a[href="/applications/simulation?kind=course"]'));
      }
    }
    if(action==="signin"||action==="open"){
      assert.equal(link,action==="signin"?"/signin-with-chatgpt?return_to="+encodeURIComponent(paths[id]):paths[id],id);
      assert.equal(href(price.querySelector("a")),link,id);
      if(id==="manual_application_tracker") assert.equal(link,trackerLink);
      if(action==="open"&&!visited.has(link)) {
        const destination = await page(link,headers);
        visited.set(link,destination);
        if(link.includes("#")) assert.ok(destination.querySelector("#"+link.split("#")[1]));
      }
    }
    summary.push({mode,id,title,goal:item.closest("article").getAttribute("data-goal"),minimum:min,release:status,action,link:link??"",api:direct.status,pricing:"PASS"});
  }
  assert.match(visited.get("/aps-calculator").querySelector("main").textContent,/APS estimate/);
  assert.match(visited.get("/career-matcher").querySelector("main").textContent,/marks and interests/);
  assert.match(visited.get("/application-deadlines").querySelector("main").textContent,/deadline plan/);
  const institutions=visited.get("/institutions");
  const university=institutions.querySelector('main a[href^="/institutions/"]');
  assert.ok((await page(href(university),headers)).querySelector("main h1"));
  assert.ok(visited.get("/applications/simulation?kind=course").querySelector("[data-cc-simulation]"));
  assert.equal((await post("/api/v1/aps/calculate",headers,{subjects})).includedSubjects.length,6);
  for(const type of ["careers","programmes"])assert.ok((await post("/api/v1/matches/"+type,headers,matches))[0][type==="careers"?"reasons":"explanations"].length);
  const list=await (await get("/api/v1/catalogue/programmes?q=chemical&institution=nwu",headers)).json();
  assert.equal(list.data.offerings[0].id,pilot);
  const course=await page("/courses/"+pilot,headers);
  assert.ok(course.querySelector('a[href^="/api/v1/applications/open"]'));
  assert.match(course.querySelector("main").textContent,/Fees and budgeting/);
  assert.equal((await post("/api/v1/eligibility/check",headers,{offeringId:pilot,subjects,qualificationSystem:"NSC",bachelorsEntry:true})).admissionGuaranteed,false);
  assert.ok(visited.get("/bursaries").querySelector('a[href^="/bursaries/"]'));
  const funding = await post("/api/v1/funding/matches",headers,{profile:{average:68}});
  assert.equal(funding.profileSaved,false);
  assert.ok(funding.matches.length>0);
  assert.equal(load("lib/funding/model.ts").calculateFundingGap({tuition:500},[{state:"confirmed",amountCents:300,component:"tuition"}]).shortfallCents,200);
  const privateActions = [
    ["/api/v1/me/profiles",{subjects,grade:"Grade 12",examStage:"Final NSC results",label:"Synthetic"}],
    ["/api/v1/me/favourites",{itemType:"programme",itemId:pilot}],
    ["/api/v1/me/funding-watches",{filters:{q:"engineering"}}],
    ["/api/v1/me/applications",progress],
    ["/api/v1/corrections",{recordType:"programme",recordId:pilot,message:"Synthetic test of the private correction queue",sourceUrl:"https://example.test/course"}],
  ];
  for (const [path,payload] of privateActions) await post(path,headers,payload,guest?401:201);
  await post("/api/v1/me/guided-applications",headers,{...selection,action:"prepare"},guest?401:200);
  const exported=await get("/api/v1/me/export",headers);
  assert.equal(exported.status,guest?401:200);
  if(!guest) {
    const data=await exported.json();
    assert.equal(data.favourites.length,1);
    assert.equal(data.fundingWatches.length,1);
    assert.equal(data.academicProfiles.length,1);
  }
  const previewStatus=guest?401:mode==="ultra"?200:403;
  await post(companion,headers,demoPair(),previewStatus);
  await post(companion,headers,pack,previewStatus);
  if(!guest) {
    const assistant = visited.get("/applications/assistant") ?? await page("/applications/assistant",headers);
    assert.equal(assistant.querySelector(".companion").textContent.includes("Start a preparation pack"),mode==="ultra");
    assert.ok(!assistant.querySelector(".companion").textContent.includes("Save application snapshot"));
    const selected=await page("/applications/assistant?type=institution&id=wits",headers);
    assert.equal(selected.querySelector(".companion").textContent.includes("Save application snapshot"),mode==="ultra");
    const myPlan = visited.get("/account/plan#privacy");
    assert.equal(myPlan.querySelectorAll(".pa-tile").length,mode==="ultra"?48:mode==="pro"?41:mode==="free"?25:33);
    assert.ok(myPlan.querySelector('main a[href="/product"]'));
  }
});
test("single benefit, expiry, enquiry, recoverable failure and restart",async()=>{
  const headers={[emailHeader]:"limited-finder@example.test"};
  const owner=(await (await get("/api/v1/me",headers)).json()).data.user.id;
  const id="paired_application_companion";
  await post("/api/contact",headers,{name:"Synthetic learner",email:headers[emailHeader],type:"Pricing and Plans",consent:true,subject:"Interest in CourseCompass Ultra",message:"Synthetic local enquiry to test that plan access stays unchanged."},201);
  assert.equal(result(await page("/product",headers),id),"locked");
  sqlite.prepare("INSERT INTO feature_grants(id,owner_id,feature,source) VALUES('specific',?,?,'test')").run(owner,id);
  const granted=await page("/product",headers);
  assert.equal(result(granted,id),"open");
  assert.equal(result(granted,"editable_pdf_drafts"),"locked");
  await post(companion,headers,demoPair());
  const original=env.DB.prepare;
  try {
    env.DB.prepare = (sql,...args) => {
      if(sql.includes("FROM subscription_events WHERE")) throw Error("synthetic outage");
      return original(sql,...args);
    };
    const outage = await page("/product",headers);
    assert.equal(result(outage,id),"retry");
    assert.equal(result(outage,"aps_calculator"),"open");
    assert.equal(outage.querySelector(".tf a[href*='pricing']"),null);
    assert.equal((await get("/api/v1/me/features/"+id,headers)).status,503);
  } finally {env.DB.prepare=original;}
  assert.equal(result(await page("/product",headers),id),"open");
  sqlite.exec("UPDATE feature_grants SET expires_at='2001-01-01' WHERE id='specific'");
  assert.equal(result(await page("/product",headers),id),"locked");
  await post(companion,headers,demoPair(),403);
});
test("read-only admin simulation in Products has no real identity or writable account",async()=>{
  const headers={[emailHeader]:"product-inspection@example.test"};
  await get("/api/v1/me",headers);
  sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(headers[emailHeader]);
  const matrix=await page("/admin/plans",headers);
  assert.match(matrix.querySelector("main").textContent,/Preview All tools/);
  for(const mode of ["guest",...tiers,"inspection"]){
    const enter=await get("/api/plan-preview",headers,{mode});
    assert.equal(enter.status,200);
    const session={...headers,cookie:enter.headers.get("set-cookie").split(";")[0]};
    const view=await page("/product",session);
    assert.match(view.body.textContent,/Administrator preview/);
    assert.ok(!view.body.textContent.includes(headers[emailHeader]));
    assert.equal(result(view,"editable_pdf_drafts"),["ultra","inspection"].includes(mode)?"open":"locked");
    assert.equal(view.querySelectorAll(".tf a[href^='/signin-with-chatgpt']").length,0);
    await post(companion,session,demoPair(),403);
    await post("/api/v1/me/applications",session,progress,403);
    assert.equal((await get("/api/plan-preview",session,{mode:"exit"})).status,200);
  }
  if(process.env.CC_RESULTS)writeFileSync(process.env.CC_RESULTS+"/product-parity.json",JSON.stringify(summary,null,2));
});
