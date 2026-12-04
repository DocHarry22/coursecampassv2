import { catalogueFixture } from "./catalogue-fixture.mjs";
import { env } from "./cloudflare-workers-mock.mjs";
env.DB = catalogueFixture().db;
env.COURSECOMPASS_PROFILE_KEY = Buffer.alloc(32, 5).toString("base64");
import assert from "node:assert/strict";
import test from "node:test";

test("built guided flow resumes after sign-in/profile, saves preparation and protects private data",async()=>{
  const headers={"oai-authenticated-user-email":"synthetic-guided-render@example.test"};
  const anon=await request("/apply?type=institution&id=wits");assert.ok(anon.status===307||(await anon.text()).includes("signin-with-chatgpt"));
  const incomplete=await request("/apply?type=institution&id=wits",{headers});assert.ok(incomplete.status===307||(await incomplete.text()).includes("application-profile"));
  const profile={givenNames:"Synthetic Render",surname:"Learner",dateOfBirth:"1998-04-12",ageGroup:"adult",citizenship:"South African",identityType:"provide_at_source",contactEmail:"synthetic@example.test",mobile:"+27820000000",addressLine:"Synthetic address",city:"Test city",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",previousStudy:"none",consentToStore:true};
  const saved=await request("/api/v1/me/application-profile",{method:"PUT",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({profile,complete:true})});assert.equal(saved.status,200);
  const guide=await request("/apply?type=institution&id=wits",{headers});assert.equal(guide.status,200);const html=await guide.text();assert.match(guide.headers.get("cache-control")??"",/private.*no-store/);assert.match(html,/Keep your details ready/);assert.match(html,/Save and open official page/);assert.match(html,/www\.wits\.ac\.za/);assert.match(html,/Synthetic Render/);
  const opened=await request("/api/v1/me/guided-applications",{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({type:"institution",id:"wits",action:"open",acknowledged:true})});assert.equal(opened.status,200);const result=(await opened.json()).data;assert.equal(result.record.state,"portal_opened");assert.equal(result.submittedToProvider,false);assert.equal(result.profileTransferred,false);
  const other=await request("/api/v1/me/application-profile",{headers:{"oai-authenticated-user-email":"other-synthetic@example.test"}});assert.equal((await other.json()).data,null);
});

test("funding pages render reviewed routes, official evidence and a private tracker boundary",async()=>{
 const page=await request("/bursaries");assert.equal(page.status,200);const html=await page.text();assert.match(html,/Find support for your next step/);assert.match(html.replace(/<!--[\s\S]*?-->/g,""),/20 funding routes/);assert.match(html,/MQA existing-bursar continuation/);assert.doesNotMatch(html,/No current funding opportunity has passed|Funding directory temporarily unavailable/);
 const detail=await request("/bursaries/cc-funding-mqa-renewal");assert.equal(detail.status,200);const body=await detail.text();assert.match(body,/Check recorded conditions/);assert.match(body,/2027-01-15/);assert.match(body,/mqa\.org\.za/);assert.match(body,/already an MQA bursar/i);assert.match(body,/provider-specific document checklist/i);
 const tracker=await request("/funding/tracker");const trackerHtml=await tracker.text();assert.ok(tracker.status===307||trackerHtml.includes("signin-with-chatgpt"));
});

test("built funding API pages correctly and the MCP discovery has no anonymous writer",async()=>{
 const r=await request("/api/v1/funding?pageSize=3&type=student_loan");assert.equal(r.status,200);const b=await r.json();assert.equal(b.data.items.length,3);assert.equal(b.data.total,5);
 const missing=await request("/api/v1/funding/cc-funding-nwu-merit-first");assert.equal(missing.status,404);
 const mcp=await request("/mcp",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"funding_monitor_run",arguments:{}}})});assert.equal((await mcp.json()).result.isError,true);
});

let workerPromise;

async function loadWorker() {
  if (workerPromise) return workerPromise;
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-${Math.random()}`);
  workerPromise = import(workerUrl.href).then(({ default: worker }) => worker);
  return workerPromise;
}

async function request(path = "/", init) {
  const worker = await loadWorker();
  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html", ...init?.headers },
      ...init,
    }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the CourseCompass product home", async () => {
  const response = await request();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();

  assert.match(html, /Course Compass/i);
  assert.match(html, /Find the Right Path/i);
  assert.match(html, /Build.*Your Future/i);
  assert.match(html, /South African students discover courses/i);
  assert.match(html, /Guidance only.*verify current requirements/i);
  assert.doesNotMatch(html, /Admin Dashboard/i);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
  assert.match(html, /action="\/courses" method="get"/i);
  assert.match(html, /href="\/product\/how-it-works"/i);
  assert.match(html, /href="\/scholarships"/i);
  assert.match(html, /href="\/signup"/i);
});

test("resolves public detail links and legacy institution ids", async () => {
  const paths = [
    "/careers/software-developer",
    "/careers/millwright",
    "/courses/uct-bsc-computer-science",
    "/courses/uct-bachelor-computer-science",
    "/institutions/uct",
    "/about",
    "/product",
    "/product/how-it-works",
    "/product/course-matching",
    "/product/aps-calculator",
    "/product/application-tracker",
    "/product/career-guidance",
    "/explore",
    "/pricing",
    "/resources",
    "/guides",
    "/blog",
    "/faq",
    "/partners",
    "/contact",
    "/signup",
    "/forgot-password",
    "/cookies",
    "/accessibility",
    "/privacy",
    "/terms",
    "/disclaimer",
  ];
  for (const path of paths) {
    const response = await request(path);
    assert.notEqual(response.status, 404, `${path} must resolve to a page or canonical redirect`);
  }
});

test("redirects signed-out visitors away from the protected admin portal", async () => {
  const response = await request("/admin");
  if ([302, 303, 307, 308].includes(response.status)) assert.match(response.headers.get("location") ?? "", /signin-with-chatgpt/i);
  else {
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /NEXT_REDIRECT/i);
    assert.match(html, /signin-with-chatgpt/i);
    assert.doesNotMatch(html, /Administrator access is required/i);
  }
});

test("exposes a safe versioned health endpoint", async () => {
  const response = await request("/api/v1/health", { headers: { accept: "application/json" } });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.data?.status, "ok");
  assert.equal(body.meta?.apiVersion, "v1");
  assert.doesNotMatch(JSON.stringify(body), /secret|password|token/i);
});

const academicProfile = {
  subjects: [
    { subjectId: "home-language", mark: 68 },
    { subjectId: "first-additional-language", mark: 64 },
    { subjectId: "mathematics", mark: 66 },
    { subjectId: "life-orientation", mark: 78 },
    { subjectId: "physical-sciences", mark: 63 },
    { subjectId: "geography", mark: 61 },
    { subjectId: "information-technology", mark: 72 },
  ],
};

async function postJson(path, value) {
  return request(path, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(value),
  });
}

test("calculates APS through the versioned API", async () => {
  const response = await postJson("/api/v1/aps/calculate", academicProfile);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(typeof body.data?.score, "number");
  assert.equal(body.data?.includedSubjects?.length, 6);
  assert.match(body.data?.dataLabel ?? "", /demonstration/i);
});

test("returns explained programme and career matches through the API", async () => {
  const matchingInput = {
    ...academicProfile,
    interestAnswers: [
      { questionId: "mathematics", score: 5 },
      { questionId: "laboratory", score: 5 },
      { questionId: "water", score: 3 },
      { questionId: "hands-on", score: 3 },
    ],
    preferences: { studyRoutes: ["university", "tvet"] },
  };

  const [programmeResponse, careerResponse] = await Promise.all([
    postJson("/api/v1/matches/programmes", matchingInput),
    postJson("/api/v1/matches/careers", matchingInput),
  ]);
  assert.equal(programmeResponse.status, 200);
  assert.equal(careerResponse.status, 200);

  const programmeBody = await programmeResponse.json();
  const careerBody = await careerResponse.json();
  assert.equal(programmeBody.ok, true);
  assert.equal(careerBody.ok, true);
  assert.ok(programmeBody.data.length > 0);
  assert.ok(careerBody.data.length > 0);
  assert.ok(programmeBody.data[0].explanations.length > 0);
  assert.ok(careerBody.data[0].reasons.length > 0);
});

test("rejects an invalid APS request without exposing internals", async () => {
  const response = await postJson("/api/v1/aps/calculate", {
    subjects: [{ subjectId: "mathematics", mark: 140 }],
  });
  assert.equal(response.status, 422);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.error?.code, "VALIDATION_ERROR");
  assert.doesNotMatch(JSON.stringify(body), /stack|node_modules|at POST/i);
});

test("publishes source-linked admission rules and calculates one selected method", async () => {
  const catalogueResponse = await request("/api/v1/admission-rules", {
    headers: { accept: "application/json" },
  });
  assert.equal(catalogueResponse.status, 200);
  assert.equal(catalogueResponse.headers.get("cache-control"), "no-store, max-age=0");
  const catalogue = await catalogueResponse.json();
  assert.equal(catalogue.ok, true);
  assert.ok(catalogue.data.rules.length >= 15);
  assert.ok(catalogue.data.rules.every((rule) => /^https:\/\//.test(rule.source.url)));
  assert.ok(catalogue.data.programmeRequirements.length > 0);

  const calculationResponse = await postJson("/api/v1/admission-rules", {
    ...academicProfile,
    ruleId: "up-aps-2027",
  });
  assert.equal(calculationResponse.status, 200);
  const calculation = await calculationResponse.json();
  assert.equal(calculation.ok, true);
  assert.equal(calculation.data.scores.length, 1);
  assert.equal(calculation.data.scores[0].rule.id, "up-aps-2027");
  assert.equal(typeof calculation.data.scores[0].score, "number");
  assert.ok(calculation.data.programmeAssessments.length > 0);
});

test("rejects unknown admission rules without exposing internals", async () => {
  const response = await postJson("/api/v1/admission-rules", {
    ...academicProfile,
    ruleId: "invented-university-method",
  });
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.error?.code, "RULE_NOT_FOUND");
  assert.doesNotMatch(JSON.stringify(body), /stack|node_modules|token/i);
});

test("denies dashboard and admin APIs before any database access when signed out", async () => {
  const [dashboardResponse, adminResponse] = await Promise.all([
    request("/api/v1/me", { headers: { accept: "application/json" } }),
    request("/api/v1/admin", { headers: { accept: "application/json" } }),
  ]);

  assert.equal(dashboardResponse.status, 401);
  assert.equal(adminResponse.status, 403);
  const dashboardBody = await dashboardResponse.json();
  const adminBody = await adminResponse.json();
  assert.equal(dashboardBody.error?.code, "AUTHENTICATION_REQUIRED");
  assert.equal(adminBody.error?.code, "ADMIN_REQUIRED");
  assert.doesNotMatch(JSON.stringify([dashboardBody, adminBody]), /stack|D1_ERROR|secret|token/i);
});

test("protects every new administrator API surface before database access", async () => {
  const paths = [
    "/api/admin/dashboard/summary",
    "/api/admin/dashboard/alerts",
    "/api/admin/institutions",
    "/api/admin/courses",
    "/api/admin/users",
    "/api/admin/imports",
    "/api/admin/moderation-reports",
    "/api/admin/audit-logs",
  ];
  const responses = await Promise.all(paths.map((path) => request(path, { headers: { accept: "application/json" } })));
  assert.ok(responses.every((response) => response.status === 401));
  for (const response of responses) {
    const body = await response.json();
    assert.equal(body.error?.code, "AUTHENTICATION_REQUIRED");
    assert.doesNotMatch(JSON.stringify(body), /stack|D1_ERROR|secret|token/i);
  }
});


test("readiness fails closed when storage is unavailable while liveness stays healthy", async () => {
  const db = env.DB; delete env.DB;
  const response = await request("/api/v1/readiness");
  env.DB = db;
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store, max-age=0");
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.data.storage, "unavailable");
  assert.doesNotMatch(JSON.stringify(body), /stack|binding|D1_ERROR|password|token/i);
});

test("institution aliases use the same admission rules as the official calculator", async () => {
  for (const [alias, ruleId] of [["nwu", "nwu-aps-2027"], ["wits", "wits-aps-2027"], ["up", "up-aps-2027"], ["uj", "uj-aps-2027"]]) {
    const api = await postJson("/api/v1/aps/calculate", { ...academicProfile, institutionId: alias });
    const official = await postJson("/api/v1/admission-rules", { ...academicProfile, ruleId });
    assert.equal(api.status, 200);
    const a = await api.json(); const b = await official.json();
    assert.equal(a.data.method.id, ruleId);
    assert.equal(a.data.total, b.data.scores[0].score);
    assert.deepEqual(a.data.breakdown, b.data.scores[0].breakdown);
  }
});


test("published catalogue routes and detail pages share the seeded records", async () => {
  const listing = await (await request("/api/v1/catalogue/programmes")).json();
  assert.equal(listing.data.total, 26);
  const row = listing.data.offerings[0];
  const page = await request(`/courses/${row.id}`);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Fees and budgeting/);
  assert.match(html, /not an approved 2027 fee/);
  assert.match(html, /Apply with guidance/);
  assert.match(html, /href="\/apply\?type=course&amp;id=/);
  const check = await postJson("/api/v1/eligibility/check", {offeringId:row.id,subjects:academicProfile.subjects,qualificationSystem:"NSC",bachelorsEntry:true});
  assert.equal(check.status,200);
  assert.equal((await check.json()).data.admissionGuaranteed,false);
});


test("catalogue API filters and paginates real records with consistent totals", async () => {
  const first = await (await request("/api/v1/catalogue/programmes?pageSize=2&page=1")).json();
  const second = await (await request("/api/v1/catalogue/programmes?pageSize=2&page=2")).json();
  assert.equal(first.data.total, 26);
  assert.equal(first.data.totalPages, 13);
  assert.equal(first.data.nextPage, 2);
  assert.equal(new Set([...first.data.offerings,...second.data.offerings].map(row=>row.id)).size,4);
  const search = await (await request("/api/v1/catalogue/programmes?q=chemical&institution=nwu&intake=2027")).json();
  assert.equal(search.data.total,1);
  const empty = await (await request("/api/v1/catalogue/programmes?institution=uct")).json();
  assert.equal(empty.data.total,0);
});


test("expanded catalogue exposes all three new institutions and their detail evidence", async () => {
  for (const [id,count] of [["up",9],["uj",3],["wits",8]]) {
    const body=await (await request(`/api/v1/catalogue/programmes?institution=${id}`)).json();assert.equal(body.data.total,count);
    assert.ok(body.data.offerings.every(row=>row.institutionId===id));
    const page=await request(`/courses/${body.data.offerings[0].id}`);assert.equal(page.status,200);const html=await page.text();
    assert.match(html,/Other selection conditions/);assert.match(html,/2026-/);
    assert.doesNotMatch(html,/NWU&#x27;s official system|NWU’s official system|NWU's official system/);
    if(id==='up') assert.match(html,/No numerical baseline has been verified/);
    if(id==='uj') assert.match(html,/Technical Mathematics|technical mathematics/);
    if(id==='wits') assert.match(html,/wait-listed/);
  }
  const unrestricted=await (await request('/api/v1/catalogue/programmes?aps=32')).json();assert.equal(unrestricted.data.total,26);
  const uj=await (await request('/api/v1/catalogue/programmes?institution=uj&aps=32')).json();assert.equal(uj.data.total,3);
  const up=await (await request('/api/v1/catalogue/programmes?institution=up&aps=34')).json();assert.equal(up.data.total,0);
  const canonical=await request('/institutions/university-of-pretoria');assert.equal(canonical.status,200);assert.match(await canonical.text(),/cc-up-chemical-contact-2027/);
});


test("built companion simulates course/funding pages and persists isolated fictional permissions",async()=>{
 for(const kind of ['course','funding']){const r=await request('/applications/simulation?kind='+kind);assert.equal(r.status,200);const html=await r.text();assert.match(html,/Kalahari Demonstration/);assert.match(html,/FICTIONAL PRACTICE ONLY/);assert.match(html,/Fill selected practice fields/);assert.match(html,/data-cc-simulation/);}
 const anon=await request('/api/v1/me/application-companion');assert.equal(anon.status,401);
 const headers={'oai-authenticated-user-email':'companion-render@example.test','Content-Type':'application/json',origin:'http://localhost'};
 const create=await request('/api/v1/me/application-companion',{method:'POST',headers,body:JSON.stringify({action:'simulation',kind:'funding'})});assert.equal(create.status,200);const id=(await create.json()).data.id;
 const saved=await request('/api/v1/me/application-companion',{headers});assert.equal(saved.status,200);assert.ok((await saved.json()).data.plans.some(p=>p.id===id));
 const page=await request('/applications/assistant',{headers});assert.equal(page.status,200);assert.match(await page.text(),/Prepare once/);assert.match(page.headers.get('cache-control'),/private.*no-store/);
 const wrong=await request('/api/v1/me/application-companion',{method:'POST',headers:{...headers,origin:'https://evil.test'},body:JSON.stringify({action:'simulation',kind:'course'})});assert.equal(wrong.status,403);
});
