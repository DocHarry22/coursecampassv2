import {candidate,reviewed,expected,checkFixture,audiences,moved,movedTotals} from "./reviewed-plans.mjs";
import { catalogueFixture } from "./catalogue-fixture.mjs";
import { env } from "./cloudflare-workers-mock.mjs";
const renderFixture = catalogueFixture();
env.DB = renderFixture.db;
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

test("public navigation and the protected dashboard return complete documents or redirects", async () => {
  const email = "synthetic-dashboard-navigation@example.test";
  const headers = { "oai-authenticated-user-email": email };
  const pricing = await request("/pricing", { headers });
  assert.equal(pricing.status, 200);
  const pricingHtml = await pricing.text();
  assert.match(pricingHtml, /<main[^>]*id="main-content"[\s\S]*Find your options for free/);
  assert.match(pricingHtml, /<a[^>]*href="\/dashboard"[^>]*>Open Dashboard<\/a>/);
  assert.equal(renderFixture.sqlite.prepare("SELECT COUNT(*) AS count FROM user_accounts WHERE email = ?").get(email).count, 0);

  const anonymous = await request("/dashboard");
  assert.equal(anonymous.status, 307);
  assert.match(anonymous.headers.get("location"), /signin-with-chatgpt/);
  const anonymousRsc = await request("/dashboard.rsc");
  assert.match(anonymousRsc.headers.get("cache-control") ?? "", /private.*no-store/);
  const incomplete = await request("/dashboard", { headers });
  assert.equal(incomplete.status, 307);
  const profileUrl = new URL(incomplete.headers.get("location"), "http://localhost");
  assert.equal(profileUrl.href, "http://localhost/application-profile?returnTo=%2Fdashboard");

  const onboarding = await request(profileUrl.pathname + profileUrl.search, { headers });
  assert.equal(onboarding.status, 200);
  assert.match(onboarding.headers.get("cache-control") ?? "", /private.*no-store/);
  assert.match(await onboarding.text(), /<main[^>]*id="main-content"[\s\S]*Prepare your details once/);

  const profile = { givenNames: "Synthetic", surname: "Navigation", dateOfBirth: "1998-04-12", ageGroup: "adult", citizenship: "South African", identityType: "provide_at_source", contactEmail: email, mobile: "+27820000000", addressLine: "Synthetic address", city: "Test city", country: "South Africa", qualificationSystem: "NSC", schoolYear: "2016", currentStage: "completed_school", previousStudy: "none", consentToStore: true };
  const saved = await request("/api/v1/me/application-profile", {
    method: "PUT", headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ profile, complete: true }),
  });
  assert.equal(saved.status, 200);

  const dashboard = await request("/dashboard", { headers });
  assert.equal(dashboard.status, 200);
  assert.match(dashboard.headers.get("cache-control") ?? "", /private.*no-store/);
  assert.match(await dashboard.text(), /<main[^>]*id="main-content"[\s\S]*Here’s your study and opportunity overview/);
  renderFixture.sqlite.prepare("UPDATE user_accounts SET last_login_at = '2026-01-01T00:00:00.000Z' WHERE email = ?").run(email);
  const profileRead = await request("/api/v1/me/application-profile", { headers });
  assert.equal(profileRead.status, 200);
  assert.equal((await profileRead.json()).data.profile.givenNames, "Synthetic");
  const data = await request("/api/v1/me", { headers });
  assert.equal(data.status, 200);
  assert.ok((await data.json()).data.catalogue.length > 0);
  assert.equal(renderFixture.sqlite.prepare("SELECT last_login_at FROM user_accounts WHERE email = ?").get(email).last_login_at, "2026-01-01T00:00:00.000Z");

  renderFixture.sqlite.prepare("UPDATE user_accounts SET status = 'suspended' WHERE email = ?").run(email);
  assert.equal((await request("/api/v1/me", { headers })).status, 401);
  assert.equal((await request("/api/v1/me/application-profile", { headers })).status, 401);
  const suspended = await request("/dashboard", { headers });
  assert.equal(suspended.status, 307);
  assert.equal(new URL(suspended.headers.get("location"), "http://localhost").href, "http://localhost/login?status=suspended");
});

test("learner launch pricing and quote enquiries use distinct working paths", async () => {
  const { parseHTML } = await import("linkedom");
  const pricing = await request("/pricing");
  assert.equal(pricing.status, 200);
  const { document } = parseHTML(await pricing.text());
  const cards = [...document.querySelectorAll(".pricing-grid article")];
  assert.deepEqual(cards.map((card) => [card.querySelector("h3").textContent, card.querySelector(".pricing-price strong").textContent]),
    [["Free", "R0"], ["Plus", "R29"], ["Pro", "R49"], ["Ultra", "R89"]]);
  assert.equal(cards[0].querySelector("a").getAttribute("href"), "/courses");
  const planIds = ["free", "plus", "pro", "ultra"];
  assert.deepEqual(cards.map((card) => card.querySelector(".pricing-feature-link").getAttribute("href")), planIds.map((id) => `#features-${id}`));
  assert.equal(document.querySelectorAll(".pricing-feature-plan").length, planIds.length);

  const learnerFeatures=Object.fromEntries(Object.entries(candidate).map(([id,[minimumPlan,status]])=>[id,{minimumPlan,status}]));
  const labels = { available: "Available now", preview: "Preview", planned: "Planned" };
  assert.equal(document.querySelectorAll(".pricing-feature").length, Object.keys(learnerFeatures).length);
  for (const [id, feature] of Object.entries(learnerFeatures)) {
    const matches = document.querySelectorAll(`#feature-${id}`);
    assert.equal(matches.length, 1, id);
    const row = matches[0];
    assert.equal(row.closest(".pricing-feature-groups").id, `features-${feature.minimumPlan}`, id);
    assert.equal(row.querySelector(".pricing-feature-status").textContent, labels[feature.status], id);
  }
  assert.equal(learnerFeatures.portal_assisted_fill.status, "planned");
  assert.equal(learnerFeatures.paired_application_companion.status, "preview");

  for (const [card, plan] of [[cards[1], "Plus"], [cards[2], "Pro"], [cards[3], "Ultra"]]) {
    const enquiry = await request(card.querySelector("a").getAttribute("href"));
    assert.equal(enquiry.status, 200);
    const form = parseHTML(await enquiry.text()).document.querySelector("form.contact-form");
    assert.equal(form.querySelector("option[selected]").textContent, "Pricing and Plans");
    assert.equal(form.querySelector('input[name="subject"]').getAttribute("value"), `Interest in CourseCompass ${plan}`);
  }

  const quote = await request(document.querySelector(".pricing-organisation a").getAttribute("href"));
  assert.equal(quote.status, 200);
  const quoteForm = parseHTML(await quote.text()).document.querySelector("form.contact-form");
  assert.equal(quoteForm.querySelector("option[selected]").textContent, "School Partnership");
  assert.match(quoteForm.textContent, /estimated learner count/);

  const lead = await postJson("/api/contact", {
    name: "Synthetic Pricing Enquiry",
    email: "synthetic-pricing-enquiry@example.test",
    type: "Pricing and Plans",
    subject: "Interest in CourseCompass Pro",
    message: "A synthetic enquiry about the planned reminder and calendar features.",
    consent: true,
  });
  assert.equal(lead.status, 201);
  assert.equal(renderFixture.sqlite.prepare("SELECT category FROM support_tickets WHERE requester_email = ?").get("synthetic-pricing-enquiry@example.test").category, "pricing_and_plans");
  const pricingAccount={"oai-authenticated-user-email":"synthetic-pricing-enquiry@example.test"};
  assert.equal((await request("/api/v1/me/features/paired_application_companion",{headers:pricingAccount})).status,403);
  assert.equal(renderFixture.sqlite.prepare("SELECT COUNT(*) n FROM subscription_events e JOIN user_accounts u ON u.id=e.owner_id WHERE u.email=?").get(pricingAccount["oai-authenticated-user-email"]).n,0);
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

test("resource library search and filters render the matching published cards", async () => {
  const { parseHTML } = await import("linkedom");
  const response = await request("/resources?q=grade+12+physics&collection=past-papers&year=2025&language=Afrikaans&format=PDF");
  assert.equal(response.status, 200);
  const { document } = parseHTML(await response.text());
  const results = [...document.querySelectorAll(".resource-card h3 a")];
  assert.equal(results.length, 2);
  assert.ok(results.some((link) => link.getAttribute("href") === "/resources/dbe-nsc-2025-nov-physical-sciences-paper-1"));
  assert.ok(results.every((link) => link.textContent.includes("Physical Sciences")));
  assert.equal(document.querySelector('[aria-label="Remove filter Afrikaans"]').getAttribute("href").includes("language="), false);

  const prospectus = parseHTML(await (await request("/resources?q=NWU+prospectus&collection=prospectuses")).text()).document;
  assert.match(prospectus.querySelector(".resource-card h3").textContent, /North-West University 2027/);
  const funding = parseHTML(await (await request("/resources?collection=funding")).text()).document;
  assert.equal(funding.querySelector(".resource-funding-note a").getAttribute("href"), "/bursaries");

  const empty = await request("/resources?q=missing-example-resource");
  assert.match(await empty.text(), /No matching resources/);
});

test("resource pages link verified publisher PDFs and generate original checklist downloads", async () => {
  const { parseHTML } = await import("linkedom");
  const { PDFDocument } = await import("pdf-lib");
  const response = await request("/resources/dbe-nsc-2025-nov-physical-sciences-paper-1");
  assert.equal(response.status, 200);
  const { document } = parseHTML(await response.text());
  const assets = [...document.querySelectorAll(".resource-asset-list li")];
  assert.equal(assets.length, 3);
  assert.match(assets[2].textContent, /Memo 1.*English & Afrikaans/s);
  for (const asset of assets) {
    const link = [...asset.querySelectorAll("a")].find((action) => action.textContent.trim() === "Download PDF");
    const url = new URL(link.getAttribute("href"));
    assert.equal(url.hostname, "www.education.gov.za");
    assert.equal(url.searchParams.get("forcedownload"), "true");
  }
  assert.equal((await request("/resources/dbe-nsc-2025-nov-physical-sciences-paper-1/download")).status, 404);

  const archive = await request("/resources/spu-undergraduate-prospectus-2026");
  assert.match(await archive.text(), /Archived edition/);
  const restricted = await request("/resources/unisa-old-exam-papers-access");
  const restrictedHtml = await restricted.text();
  assert.match(restrictedHtml, /Open institution access guide/);
  assert.doesNotMatch(restrictedHtml, /Download PDF/);

  const download = await request("/resources/application-documents-checklist/download");
  assert.equal(download.status, 200);
  assert.equal(download.headers.get("content-type"), "application/pdf");
  assert.equal(download.headers.get("content-disposition"), 'attachment; filename="application-documents-checklist.pdf"');
  const pdf = await PDFDocument.load(await download.arrayBuffer());
  assert.equal(pdf.getTitle(), "Study application documents checklist");
  assert.ok(pdf.getPageCount() > 0);
});

test("source register, course and funding pages link to the calculation evidence", async () => {
  const { parseHTML } = await import("linkedom");
  const register = await request("/resources/sources?group=courses&q=chemical+engineering");
  assert.equal(register.status, 200);
  const citations = parseHTML(await register.text()).document;
  assert.match(citations.querySelector("#source-results").textContent, /NWU 2027 Grade 12 prospectus/);
  assert.ok(citations.querySelector('a[href="/courses/cc-nwu-potchefstroom-chemical-contact-2027#sources"]'));

  const methods = parseHTML(await (await request("/resources/methodology")).text()).document;
  assert.match(methods.querySelector(".data-worked-example tfoot").textContent, /NWU APS\s*36/);
  assert.match(methods.querySelector("#nwu-aps-2027").textContent, /Appendix 2/);
  assert.match(methods.querySelector("#dashboard").textContent, /recorded average of\s*50%/);

  const course = await request("/courses/cc-nwu-potchefstroom-chemical-contact-2027");
  const courseDocument = parseHTML(await course.text()).document;
  assert.match(courseDocument.querySelector("#requirement-source").textContent, /Engineering table/);
  assert.ok(courseDocument.querySelector('a[href="/resources/methodology#nwu-aps-2027"]'));
  assert.ok(courseDocument.querySelector('a[href="/resources/nwu-undergraduate-prospectus-2027"]'));

  const funding = await request("/bursaries/cc-funding-nsfas-bursary");
  assert.equal(funding.status, 200);
  const fundingDocument = parseHTML(await funding.text()).document;
  assert.ok(fundingDocument.querySelector("#funding-sources"));
  assert.ok(fundingDocument.querySelector('a[href="/resources/methodology#funding"]'));
  assert.ok(fundingDocument.querySelector('a[href="/resources/nsfas-applications-faq-2027"]'));
  assert.equal(fundingDocument.querySelector('a[href="/resources/nsfas-application-guide"]'), null, "undated guide is not a year match");
});

test("resource bookmarks are private, idempotent and included in account totals, export and deletion", async () => {
  const id = "dbe-nsc-2025-nov-physical-sciences-paper-1";
  const path = `/api/v1/me/resource-bookmarks/${id}`;
  const ownerEmail = "synthetic-resource-bookmark-owner@example.test";
  const owner = { "oai-authenticated-user-email": ownerEmail };
  const other = { "oai-authenticated-user-email": "synthetic-resource-bookmark-other@example.test" };
  assert.equal((await request(path)).status, 401);
  const gated = await request("/resources/saved");
  assert.equal(gated.status, 307);
  assert.match(gated.headers.get("cache-control") ?? "", /private.*no-store/);
  const detailBefore = await request(`/resources/${id}`, { headers: owner });
  assert.match(await detailBefore.text(), /Checking saved status/);
  assert.equal((await request("/api/v1/me", { headers: owner })).status, 200);
  assert.equal((await request(path, { method: "PUT", headers: { ...owner, "sec-fetch-site": "cross-site" } })).status, 403);
  assert.equal((await request("/api/v1/me/resource-bookmarks/missing-resource", { method: "PUT", headers: owner })).status, 404);

  const saves = await Promise.all([
    request(path, { method: "PUT", headers: owner }),
    request(path, { method: "PUT", headers: owner }),
  ]);
  assert.deepEqual(saves.map((result) => result.status), [200, 200]);
  assert.equal((await (await request(path, { headers: owner })).json()).data.saved, true);
  assert.equal((await (await request(path, { headers: other })).json()).data.saved, false);
  const othersRemoval = await request(path, { method: "DELETE", headers: other });
  assert.equal(othersRemoval.status, 200);
  assert.equal((await (await request(path, { headers: owner })).json()).data.saved, true);
  const savedPage = await request("/resources/saved", { headers: owner });
  assert.match(savedPage.headers.get("cache-control") ?? "", /private.*no-store/);
  assert.match(await savedPage.text(), /Physical Sciences Paper 1/);
  assert.doesNotMatch(await (await request("/resources/saved", { headers: other })).text(), /Physical Sciences Paper 1/);

  const account = (await (await request("/api/v1/me", { headers: owner })).json()).data;
  assert.equal(account.counts.resourceBookmarks, 1);
  assert.equal(account.counts.favourites, 0);
  assert.ok(account.catalogue.some((item) => item.institutionName === "North-West University" && item.province));
  const exported = await (await request("/api/v1/me/export", { headers: owner })).json();
  assert.deepEqual(exported.resourceBookmarks.map(({ resourceId }) => resourceId), [id]);

  assert.equal((await request(path, { method: "DELETE", headers: owner })).status, 200);
  assert.match(await (await request("/resources/saved", { headers: owner })).text(), /Save a paper/);
  assert.equal((await request(path, { method: "PUT", headers: owner })).status, 200);
  const deletion = await request("/api/v1/me", {
    method: "DELETE", headers: { ...owner, "Content-Type": "application/json" }, body: JSON.stringify({ confirm: "DELETE MY ACCOUNT" }),
  });
  assert.equal(deletion.status, 200);
  assert.equal(renderFixture.sqlite.prepare("SELECT COUNT(*) AS n FROM resource_bookmarks WHERE owner_id = ?").get(account.user.id).n, 0);
});

test("saved marks average counts a recorded zero and gives an empty state for missing marks", () => {
  const { summarizeRecordedMarks } = renderFixture.load("lib/dashboard/recorded-marks.ts");
  const marks = [{ subjectId: "mathematics", mark: 70 }, { subjectId: "physical-sciences", mark: 0 }, { subjectId: "life-sciences", mark: 80 }];
  assert.equal(summarizeRecordedMarks(marks).average, 50);
  assert.equal(summarizeRecordedMarks([{ subjectId: "mathematics", mark: 0 }]).average, 0);
  assert.equal(summarizeRecordedMarks(undefined).average, null);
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
  assert.match(html, /href="\/bursaries"/i);
  assert.match(html, /href="\/career-matcher"/i);
  assert.doesNotMatch(html, /Join the Community/i);
  const legacy = await request("/scholarships");
  assert.equal(legacy.status, 307);
  assert.equal(new URL(legacy.headers.get("location"), "http://localhost").pathname, "/bursaries");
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
  assert.equal(listing.data.total, 38);
  const row = listing.data.offerings[0];
  const page = await request(`/courses/${row.id}`);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Fees and budgeting/);
  assert.match(html, /not an approved 2027 fee/);
  assert.match(html, /Apply with guidance/);
  assert.match(html, /href="\/api\/v1\/applications\/open\?type=course&amp;id=/);
  const check = await postJson("/api/v1/eligibility/check", {offeringId:row.id,subjects:academicProfile.subjects,qualificationSystem:"NSC",bachelorsEntry:true});
  assert.equal(check.status,200);
  assert.equal((await check.json()).data.admissionGuaranteed,false);
});


test("catalogue API filters and paginates real records with consistent totals", async () => {
  const first = await (await request("/api/v1/catalogue/programmes?pageSize=2&page=1")).json();
  const second = await (await request("/api/v1/catalogue/programmes?pageSize=2&page=2")).json();
  assert.equal(first.data.total, 38);
  assert.equal(first.data.totalPages, 19);
  assert.equal(first.data.nextPage, 2);
  assert.equal(new Set([...first.data.offerings,...second.data.offerings].map(row=>row.id)).size,4);
  const search = await (await request("/api/v1/catalogue/programmes?q=chemical&institution=nwu&intake=2027")).json();
  assert.equal(search.data.total,1);
  const empty = await (await request("/api/v1/catalogue/programmes?institution=uct")).json();
  assert.equal(empty.data.total,0);
});


test("expanded catalogue exposes all three new institutions and their detail evidence", async () => {
  for (const [id,count] of [["up",19],["uj",3],["wits",8]]) {
    const body=await (await request(`/api/v1/catalogue/programmes?institution=${id}`)).json();assert.equal(body.data.total,count);
    assert.ok(body.data.offerings.every(row=>row.institutionId===id));
    const page=await request(`/courses/${body.data.offerings[0].id}`);assert.equal(page.status,200);const html=await page.text();
    assert.match(html,/Other selection conditions/);assert.match(html,/2026-/);
    assert.doesNotMatch(html,/NWU&#x27;s official system|NWU’s official system|NWU's official system/);
    if(id==='up') assert.match(html,/No numerical baseline has been verified/);
    if(id==='uj') assert.match(html,/Technical Mathematics|technical mathematics/);
    if(id==='wits') assert.match(html,/wait-listed/);
  }
  const unrestricted=await (await request('/api/v1/catalogue/programmes?aps=32')).json();assert.equal(unrestricted.data.total,38);
  const uj=await (await request('/api/v1/catalogue/programmes?institution=uj&aps=32')).json();assert.equal(uj.data.total,3);
  const up=await (await request('/api/v1/catalogue/programmes?institution=up&aps=34')).json();assert.equal(up.data.total,10);assert.ok(up.data.offerings.every(o=>o.studyField!=="engineering"));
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

// Exercise the built shared template and the existing database boundary.
test('course redesign renders navigable sections, labelled fields and unchanged official evidence', async () => {
  const {parseHTML}=await import('linkedom');
  const response=await request('/courses/cc-nwu-potchefstroom-chemical-contact-2027');
  assert.equal(response.status,200);
  const {document}=parseHTML(await response.text());
  assert.ok(document.querySelector('.cc-course-layout > .cc-course-main'));
  const ids=[...document.querySelectorAll('[id]')].map(node=>node.id);
  assert.equal(new Set(ids).size,ids.length,'Every label and anchor must target a unique ID');
  assert.ok(document.querySelector('.cc-course-layout > .cc-course-sidebar'));
  assert.equal(document.querySelector('.article-layout'),null);
  const sectionLinks=[...document.querySelectorAll('nav[aria-label="Course sections"] a')];
  assert.equal(sectionLinks.length,6);
  for (const link of sectionLinks) assert.ok(document.querySelector(link.getAttribute('href')));
  const form=document.querySelector('#check-my-fit form');
  assert.ok([...form.attributes].some(attribute=>attribute.name.toLowerCase()==='novalidate'));
  assert.equal(form.querySelectorAll('input[type="number"]').length,7);
  for (const field of form.querySelectorAll('input, select')) assert.ok(form.querySelector(`label[for="${field.id}"]`));
  assert.match(document.querySelector('.cc-course-intake').textContent,/Applications closed/);
  assert.equal([...document.querySelector('.cc-course-intake time').attributes].find(attribute=>attribute.name.toLowerCase()==='datetime')?.value,'2026-12-04');
  assert.equal(document.querySelectorAll('.cc-course-sources li').length,6);
  for (const link of document.querySelectorAll('.cc-course-page a[href^="/api/v1/applications/open?"]')) assert.equal(link.getAttribute('target'),'_top','Guidance must navigate the full document through the protected checkpoint');
  assert.match(document.querySelector('.cc-course-fee-scenario').textContent,/not an approved 2027 fee/);
  assert.match(document.querySelector('.cc-fit-privacy').textContent,/not saved or sent/);
});

test('shared course template handles long titles, unknown status and absent optional fee/code data', async () => {
  const id='cc-up-chemical-contact-2027';
  const record=await env.DB.prepare('SELECT payload_json FROM content_records WHERE id=?').bind(id).first();
  const original=record.payload_json, offering=JSON.parse(original);
  offering.name='Bachelor of Engineering with an extended interdisciplinary specialisation in sustainable industrial systems, water treatment, materials, energy and chemical process engineering';
  offering.description=''; offering.officialProgrammeCode=null; offering.historicalIdentifiers=[];
  offering.fees.scenario=null; offering.fees.publishedEstimateCents=null; delete offering.fees.publishedRange;
  offering.application.status='unknown'; offering.application.closingDate=null;
  try {
    await env.DB.prepare('UPDATE content_records SET payload_json=? WHERE id=?').bind(JSON.stringify(offering),id).run();
    const response=await request(`/courses/${id}`); assert.equal(response.status,200);
    const {parseHTML}=await import('linkedom'); const {document}=parseHTML(await response.text());
    assert.equal(document.querySelector('.cc-course-hero h1').textContent,offering.name);
    assert.match(document.querySelector('.cc-course-intake').textContent,/Status unconfirmed/);
    assert.match(document.querySelector('#fees-funding').textContent,/No numerical baseline has been verified/);
    assert.match(document.querySelector('#applications').textContent,/official application code has not been confirmed/);
    assert.doesNotMatch(document.querySelector('.cc-course-page').textContent,/undefined|NaN/);
  } finally { await env.DB.prepare('UPDATE content_records SET payload_json=? WHERE id=?').bind(original,id).run(); }
});


test("application-profile checkpoint renders protected content and preserves the course return path", async () => {
  const target='/apply?type=course&id=cc-nwu-potchefstroom-chemical-contact-2027';
  const path='/application-profile?returnTo='+encodeURIComponent(target);
  const anonymous=await request(path);
  assert.ok(anonymous.status===307 || (await anonymous.text()).includes('signin-with-chatgpt'));
  const response=await request(path,{headers:{'oai-authenticated-user-email':'synthetic-course-profile@example.test'}});
  assert.equal(response.status,200);
  const html=await response.text();
  assert.match(html,/Prepare your details once/);
  assert.match(html,/Loading your saved profile/);
  assert.match(response.headers.get('cache-control'),/private.*no-store/);
});


test("course guidance entry preserves identity, profile completion and the canonical target", async () => {
  const path='/api/v1/applications/open?type=course&id=cc-nwu-potchefstroom-chemical-contact-2027';
  const anonymous=await request(path);assert.equal(anonymous.status,303);assert.match(anonymous.headers.get('location'),/signin-with-chatgpt/);
  const incomplete=await request(path,{headers:{'oai-authenticated-user-email':'synthetic-course-entry@example.test'}});
  assert.equal(incomplete.status,303);assert.match(incomplete.headers.get('location'),/application-profile\?returnTo=/);
  assert.match(decodeURIComponent(incomplete.headers.get('location')),/\/apply\?type=course&id=cc-nwu-potchefstroom-chemical-contact-2027/);
  assert.match(incomplete.headers.get('cache-control'),/private.*no-store/);
  const completed=await request(path,{headers:{'oai-authenticated-user-email':'synthetic-guided-render@example.test'}});
  assert.equal(completed.status,303);assert.equal(new URL(completed.headers.get('location')).pathname,'/apply');
  const invalid=await request('/api/v1/applications/open?type=external&id=https://example.test');assert.equal(invalid.status,422);
});

const contributionApi = "/api/v1/me/resource-contributions";
const reviewApi = "/api/admin/resource-contributions";
const reviewer = "synthetic-resources-editor@example.test";
const contributor = "synthetic-resources-free@example.test";
const otherContributor = "synthetic-resources-other@example.test";
const identity = (email) => ({ "oai-authenticated-user-email": email });
const verified = {
  feedback: "Matches the public publisher record.",
  evidence: "Checked the publisher URL, its document scope and free access.",
  sourceVerified: true,
  safetyVerified: true,
  addsValue: true,
};

const linkFixture = (suffix) => ({
  kind: "link", title: `Synthetic Mineral Science Guide ${suffix}`,
  sourceUrl: `https://example.org/resources/${suffix}.pdf`, collection: "study-guides",
  type: "Study guide", format: "publisher-pdf", publisher: "Synthetic Publisher",
  summary: "A synthetic school science guide that tests the public listing.",
  subject: "Physical Sciences", level: "Grade 12", year: "2026", language: "English",
  message: "Private note from the fixture contributor.",
});

async function contributionCommand(path, email, body, status = 200, headers = {}) {
  const response = await request(path, {
    method: "POST", headers: { ...identity(email), "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  assert.equal(response.status, status, JSON.stringify(result));
  assert.match(response.headers.get("cache-control") ?? "", /private.*no-store/);
  return result.data ?? result.error;
}

async function grantResourceEditor(email, role, institution = null) {
  const accountPage = await request("/api/v1/me", { headers: identity(email) });
  assert.equal(accountPage.status, 200);
  renderFixture.sqlite.prepare(
    `INSERT INTO admin_permissions (user_email, role, institution_id, granted_by_email, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_email) DO UPDATE SET role = excluded.role, institution_id = excluded.institution_id`,
  ).run(email, role, institution, email, new Date().toISOString(), new Date().toISOString());
}

function saveResource(email, fields, draft = {}) {
  return contributionCommand(contributionApi, email, { action: "submit", attested: true, fields, ...draft });
}

function reviewResource(item, action, details = {}, status = 200, email = reviewer) {
  return contributionCommand(reviewApi, email, { id: item.id, revision: item.revision, action, ...details }, status);
}

test("the contribution pilot gates files, age declarations and account ownership on the Worker", async () => {
  const guest = await request("/resources/contribute?kind=request");
  assert.equal(guest.status, 200);
  const guestHtml = await guest.text();
  assert.match(guestHtml, /Sign in to contribute/);
  assert.match(guestHtml, /return_to=%2Fresources%2Fcontribute%3Fkind%3Drequest/);
  assert.equal((await request(contributionApi)).status, 401);
  assert.equal((await request(reviewApi)).status, 401);
  const adultPage = await request("/resources/contribute?kind=link", { headers: identity(contributor) });
  assert.equal(adultPage.status, 200);
  const markup = await adultPage.text();
  assert.match(markup, /Public publisher link/);
  assert.match(markup, /Save draft/);
  assert.doesNotMatch(markup, /<input[^>]*type="file"/);

  const withoutDeclaration = await contributionCommand(contributionApi, contributor, {
    action: "save", attested: false, fields: linkFixture("no-consent"),
  }, 422);
  assert.equal(withoutDeclaration.code, "INVALID_CONTRIBUTION");
  const multipart = new FormData();
  multipart.set("file", new Blob(["%PDF-1.7\nSynthetic fixture"], { type: "application/pdf" }), "restricted.pdf");
  const rejected = await request(contributionApi, {
    method: "POST", body: multipart, headers: identity(contributor),
  });
  assert.equal(rejected.status, 415);
  assert.equal((await rejected.json()).error.code, "PDF_UPLOAD_UNAVAILABLE");
  await contributionCommand(contributionApi, contributor, {
    action: "submit", attested: true,
    fields: { ...linkFixture("token"), sourceUrl: "https://example.org/private.pdf?token=restricted" },
  }, 422);
  await contributionCommand(contributionApi, contributor, {
    action: "save", attested: true, fields: linkFixture("cross-origin"),
  }, 403, { Origin: "https://other.example.org" });
  assert.equal(renderFixture.sqlite.prepare("SELECT COUNT(*) AS count FROM resource_contribution_editions").get().count, 0);

  const id = crypto.randomUUID();
  const create = { action: "save", id, attested: true, fields: linkFixture("private-draft") };
  const draft = await contributionCommand(contributionApi, contributor, create);
  const retry = await contributionCommand(contributionApi, contributor, create);
  assert.equal(retry.id, draft.id);
  assert.equal(retry.revision, 1);
  assert.equal((await request(`${contributionApi}?id=${id}`, { headers: identity(otherContributor) })).status, 404);
  assert.equal((await request(`/resources/contribute?draft=${id}`, { headers: identity(otherContributor) })).status, 404);
  assert.equal((await request(`/resources/${draft.resourceId}`)).status, 404);
  await grantResourceEditor(reviewer, "content_admin");
  assert.equal((await request(`${reviewApi}?id=${id}`, { headers: identity(reviewer) })).status, 404);
  assert.equal((await request(reviewApi, { headers: identity(contributor) })).status, 403);
  await grantResourceEditor("synthetic-scoped-editor@example.test", "content_admin", "nwu");
  assert.equal((await request(reviewApi, { headers: identity("synthetic-scoped-editor@example.test") })).status, 403);
});

test("a Free account can resubmit, receive one award, and publish an official PDF link through review", async () => {
  const fields = linkFixture("approved-study");
  let item = await saveResource(contributor, fields);
  assert.equal((await request(`/resources/${item.resourceId}`)).status, 404);
  const queue = await request("/admin/resource-contributions", { headers: identity(reviewer) });
  assert.equal(queue.status, 200);
  assert.match(await queue.text(), /Synthetic Mineral Science Guide approved-study/);
  item = await reviewResource(item, "start");
  item = await reviewResource(item, "request_changes", { feedback: "Add the intended class level to the description." });
  assert.equal(item.status, "changes_requested");
  const myHistory = await request(`/resources/contributions?id=${item.id}`, { headers: identity(contributor) });
  assert.equal(myHistory.status, 200);
  assert.match(await myHistory.text(), /Add the intended class level/);
  item = await saveResource(contributor, { ...fields, level: "Grade 11" }, { id: item.id, revision: item.revision, action: "save" });
  assert.equal(item.status, "draft");
  assert.equal((await request(`${reviewApi}?id=${item.id}`, { headers: identity(reviewer) })).status, 404);
  item = await saveResource(contributor, { ...fields, level: "Grade 11" }, { id: item.id, revision: item.revision });
  item = await reviewResource(item, "start");
  await grantResourceEditor("synthetic-readonly-reviewer@example.test", "data_reviewer");
  await reviewResource(item, "publish", verified, 403, "synthetic-readonly-reviewer@example.test");
  assert.equal((await reviewResource(item, "publish", { ...verified, safetyVerified: false }, 422)).code, "REVIEW_EVIDENCE_REQUIRED");
  assert.equal((await request(`/resources/${item.resourceId}`)).status, 404);

  const competing = await Promise.all([1, 2].map(() => request(reviewApi, {
    method: "POST", headers: { ...identity(reviewer), "Content-Type": "application/json" },
    body: JSON.stringify({ id: item.id, revision: item.revision, action: "publish", ...verified }),
  })));
  assert.deepEqual(competing.map((response) => response.status).sort(), [200, 409]);
  const published = (await competing.find((response) => response.ok).json()).data;
  const page = await request(`/resources/${published.resourceId}`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("cache-control") ?? "", /no-store/);
  const html = await page.text();
  assert.match(html, /Community reviewed/);
  assert.match(html, /Open PDF/);
  assert.match(html, /Grade 11/);
  assert.doesNotMatch(html, /Private note from the fixture contributor|synthetic-resources-free/);
  assert.equal((await request(`/resources/${published.resourceId}/download`)).status, 404);

  const listing = await request("/resources?q=approved+study&level=Grade+11");
  assert.equal(listing.status, 200);
  assert.match(await listing.text(), /Synthetic Mineral Science Guide approved-study/);
  const sources = await request("/resources/sources?group=library&q=approved+study");
  assert.match(await sources.text(), /Synthetic Mineral Science Guide approved-study/);
  const points = await request(contributionApi, { headers: identity(contributor) });
  assert.equal((await points.json()).data.balance, 10);
  const bookmark = await request(`/api/v1/me/resource-bookmarks/${published.resourceId}`, {
    method: "PUT", headers: identity(contributor),
  });
  assert.equal(bookmark.status, 200);

  const duplicate = await contributionCommand(contributionApi, otherContributor, {
    action: "submit", attested: true, fields: {
      ...fields, sourceUrl: "https://www.example.org/resources/approved-study.pdf?utm_medium=test#heading",
    },
  }, 409);
  assert.equal(duplicate.code, "DUPLICATE_RESOURCE");

  const withdrawn = await contributionCommand(contributionApi, contributor, {
    action: "withdraw", id: published.id, revision: published.revision,
  });
  assert.equal(withdrawn.status, "withdrawn");
  assert.equal((await request(`/resources/${published.resourceId}`)).status, 404);
  const saved = await request("/resources/saved", { headers: identity(contributor) });
  assert.match(await saved.text(), /Resource no longer listed/);
  assert.equal((await reviewResource(withdrawn, "restore", verified, 409)).code, "CONTRIBUTION_CHANGED");

  const refiled = await saveResource(otherContributor, fields);
  const republished = await reviewResource(await reviewResource(refiled, "start"), "publish", verified);
  assert.equal(republished.status, "published");
  assert.deepEqual(renderFixture.sqlite.prepare(
    "SELECT points FROM resource_contribution_ledger WHERE contribution_id = ?",
  ).all(republished.id), []);
});

test("corrections and report takedowns change public resources without replacing the source catalogue", async () => {
  const link = await reviewResource(await reviewResource(await saveResource(contributor, linkFixture("report-action")), "start"), "publish", verified);
  const id = link.resourceId;
  const correction = await saveResource(contributor, {
    kind: "correction", resourceId: id, field: "session", value: "November supplementary",
    sourceUrl: "https://example.org/resources/notices",
  });
  const patch = await reviewResource(await reviewResource(correction, "start"), "publish", verified);
  const corrected = await request(`/resources/${id}`);
  const correctedHtml = await corrected.text();
  assert.match(correctedHtml, /November supplementary/);
  assert.match(correctedHtml, /Evidence for the latest correction/);
  assert.equal(renderFixture.sqlite.prepare(
    "SELECT points FROM resource_contribution_ledger WHERE contribution_id = ?",
  ).get(patch.id).points, 3);

  const report = await saveResource(otherContributor, {
    kind: "report", resourceId: id, reason: "copyright", message: "Synthetic report of a confirmed publisher permission concern.",
  });
  const reviewing = await reviewResource(report, "start");
  const hidden = await reviewResource(reviewing, "hide_resource", {
    reason: "copyright", feedback: "Temporarily withdrawn pending rights review.",
    evidence: "The synthetic publisher confirmed a permission concern.",
  });
  assert.equal((await request(`/resources/${id}`)).status, 404);
  assert.doesNotMatch(await (await request("/sitemap.xml")).text(), new RegExp(id));
  assert.deepEqual(renderFixture.sqlite.prepare(
    "SELECT points FROM resource_contribution_ledger WHERE contribution_id = ? ORDER BY points DESC",
  ).all(link.id).map((record) => record.points), [10, -10]);
  await reviewResource(reviewing, "hide_resource", { ...verified, reason: "copyright" }, 409);
  await contributionCommand(contributionApi, otherContributor, {
    action: "withdraw", id: hidden.id, revision: hidden.revision,
  }, 409);

  const restored = await reviewResource(hidden, "restore_resource", verified);
  assert.equal(restored.status, "resolved");
  assert.equal((await request(`/resources/${id}`)).status, 200);
  assert.equal(renderFixture.sqlite.prepare(
    "SELECT COUNT(*) AS count FROM resource_contribution_ledger WHERE contribution_id = ?",
  ).get(link.id).count, 2);
});

test("two editor approvals for the same publisher link cannot add duplicate listings or rewards", async () => {
  const fields = linkFixture("parallel-duplicate");
  const items = await Promise.all(["resource-race-one@example.test", "resource-race-two@example.test"].map((email) => saveResource(email, fields)));
  const pending = await Promise.all(items.map((item) => reviewResource(item, "start")));
  const responses = await Promise.all(pending.map((item) => request(reviewApi, {
    method: "POST", headers: { ...identity(reviewer), "Content-Type": "application/json" },
    body: JSON.stringify({ id: item.id, revision: item.revision, action: "publish", ...verified }),
  })));
  assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);
  const row = renderFixture.sqlite.prepare(
    "SELECT COUNT(*) AS count FROM resource_contribution_editions WHERE contribution_id IN (?, ?)",
  ).get(...items.map((item) => item.id));
  assert.equal(row.count, 1);
  const ledger = renderFixture.sqlite.prepare(
    "SELECT COUNT(*) AS count FROM resource_contribution_ledger WHERE contribution_id IN (?, ?)",
  ).get(...items.map((item) => item.id));
  assert.equal(ledger.count, 1);
});

test("the rewards cap and account data controls are enforced separately from catalogue publishing", async () => {
  const email = "synthetic-resource-erasure@example.test";
  const olderCap = env.RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP;
  env.RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP = "3";
  try {
    const draft = await contributionCommand(contributionApi, email, {
      action: "save", attested: true, fields: linkFixture("erasable-draft"),
    });
    const published = await reviewResource(await reviewResource(await saveResource(email, linkFixture("retain-public")), "start"), "publish", verified);
    const output = await request("/api/v1/me/export", { headers: identity(email) });
    assert.equal(output.status, 200);
    const { resourceContributions } = await output.json();
    assert.equal(resourceContributions.balance, 0);
    assert.equal(resourceContributions.dailyCap, 3);
    assert.equal(resourceContributions.contributions.length, 2);
    assert.deepEqual(resourceContributions.ledger, []);

    const removed = await request("/api/v1/me", {
      method: "DELETE", headers: { ...identity(email), "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: "DELETE MY ACCOUNT" }),
    });
    assert.equal(removed.status, 200);
    assert.equal(renderFixture.sqlite.prepare("SELECT 1 FROM resource_contributions WHERE id = ?").get(draft.id), undefined);
    const retained = renderFixture.sqlite.prepare(
      "SELECT owner_id, payload_json, consent_version FROM resource_contributions WHERE id = ?",
    ).get(published.id);
    assert.equal(retained.owner_id, null);
    assert.equal(retained.consent_version, null);
    assert.deepEqual(JSON.parse(retained.payload_json), { kind: "link" });
    assert.equal((await request(`/resources/${published.resourceId}`)).status, 200);
  } finally {
    if (olderCap === undefined) delete env.RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP;
    else env.RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP = olderCap;
  }
});

test("missing items resolve privately and a verified report can remove a seeded download until it is restored", async () => {
  const missing = await saveResource(otherContributor, {
    kind: "request", title: "Synthetic requested workbook", collection: "study-guides",
    message: "Please find an authorised workbook for a Grade 6 class.",
  });
  const processed = await reviewResource(await reviewResource(missing, "start"), "resolve", {
    feedback: "Added the requested workbook to the editorial sourcing queue.",
  });
  assert.equal(processed.status, "resolved");
  assert.doesNotMatch(await (await request("/resources?q=synthetic+requested+workbook")).text(), /Synthetic requested workbook/);

  const seedId = "application-documents-checklist";
  const before = await request(`/resources/${seedId}/download`);
  assert.equal(before.status, 200);
  const report = await saveResource(otherContributor, {
    kind: "report", resourceId: seedId, reason: "incorrect",
    message: "This synthetic report checks a withdrawal of a generated checklist.",
  });
  const hidden = await reviewResource(await reviewResource(report, "start"), "hide_resource", {
    reason: "incorrect", feedback: "The checklist is temporarily under review.",
    evidence: "Synthetic evidence for testing that downloads are removed during review.",
  });
  const during = await request(`/resources/${seedId}/download`);
  assert.equal(during.status, 404);
  assert.match(during.headers.get("cache-control") ?? "", /no-store/);
  assert.equal((await request(`/resources/${seedId}`)).status, 404);
  await reviewResource(hidden, "restore_resource", verified);
  assert.equal((await request(`/resources/${seedId}/download`)).status, 200);
});

test("plan preview is account-bound, role-checked and read-only on the built site",async()=>{
  const email="preview-role@example.test";
  const identity={"oai-authenticated-user-email":email};
  const post=(mode,cookie="")=>request("/api/plan-preview",{method:"POST",headers:{...identity,origin:"http://localhost","Content-Type":"application/json",cookie},body:JSON.stringify({mode})});
  assert.equal((await post("ultra")).status,403);
  renderFixture.sqlite.prepare("UPDATE user_accounts SET role='admin' WHERE email=?").run(email);
  const page=await request("/admin/plans",{headers:identity});
  assert.equal(page.status,200);
  assert.match(await page.text(),/Test plan access/);
  const db=renderFixture.sqlite;
  for(const mode of ["guest","free","plus","pro","ultra","inspection"]){
    const enter=await post(mode);
    assert.equal(enter.status,200,mode);
    const cookie=enter.headers.get("set-cookie").split(";")[0];
    const headers={...identity,cookie};
    const access=await request("/api/v1/me/features/editable_pdf_drafts",{headers});
    assert.equal(access.status,mode==="guest"?401:["ultra","inspection"].includes(mode)?200:403,mode);
    const page=await request(mode==="guest"?"/pricing":"/account/plan",{headers});
    const html=await page.text();
    assert.ok(html.includes("Administrator preview"),mode);
    assert.equal(html.includes(email),false);
    if(mode!=="guest"){
      const dash=await request("/dashboard",{headers});
      assert.equal(dash.status,200,mode);
      assert.ok((await dash.text()).includes("Demo Learner"),mode);
      const account=(await (await request("/api/v1/me",{headers})).json()).data;
      assert.equal(account.user.role,"learner");
      assert.equal(account.profiles[0].label,"Sample results");
    }
    assert.equal((await request("/api/v1/me/features/calendar_export",{headers})).status,mode==="guest"?401:["pro","ultra","inspection"].includes(mode)?200:403);
    assert.equal((await request("/api/contact",{headers,method:"POST"})).status,403);
    assert.equal((await request("/api/v1/me",{headers,method:"DELETE"})).status,403);
    assert.equal((await request("/api/v1/me/features/editable_pdf_drafts",{headers:{...headers,"oai-authenticated-user-email":"other@example.test"}})).status,401);
    db.exec("UPDATE plan_previews SET expires_at='2001-01-01'");
    assert.equal((await request("/api/v1/me/features/editable_pdf_drafts",{headers})).status,401);
    assert.equal((await post("exit",cookie)).status,200);
    assert.equal((await request("/admin/plans",{headers:identity})).status,200);
  }
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_accounts WHERE id LIKE 'preview-%'").get().n,0);
});

test("245 reviewed built access decisions and isolated account re-entry",async()=>{
  checkFixture();
  const matrix=candidate;
  const tiers=["free","plus","pro","ultra"];

  const db=renderFixture.sqlite;
  const headers={"oai-authenticated-user-email":"plan-checks@example.test"};
  let count=0;
  for(const mode of ["guest",...tiers]){
    if(mode!=="guest"){
      const me=await (await request("/api/v1/me",{headers})).json();
      const id=me.data.user.id;
      if(mode!=="free")db.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES (?,?,?,'active','2026-12-12','check')").run("event-"+mode,id,mode);
      const plan=await request("/account/plan",{headers});
      assert.ok((await plan.text()).toLowerCase().includes("<h1>"+mode+"</h1>"));
      assert.equal((await request("/api/v1/me")).status,401);
      assert.equal((await (await request("/api/v1/me",{headers})).json()).data.user.id,id);
    }
    let allowed=0;
    for(const id of Object.keys(matrix)){
      const res=await request("/api/v1/me/features/"+id+"?plan=ultra",{headers:mode==="guest"?{}:headers});
      assert.equal(res.status,expected(mode,id,matrix).code,mode+" "+id);count++;
      allowed+=Number(res.ok);
    }
    assert.equal(allowed,reviewed.allowed[audiences.indexOf(mode)]);
  }
  assert.equal(count,reviewed.size*5);
});

test("Free owner saves and edits marks, saves a course, watches funding and exports without a paid record",async()=>{
 const headers={"oai-authenticated-user-email":"free-preserve@example.test","Content-Type":"application/json",origin:"http://localhost"};
 const write=(path,payload,method="POST",h=headers)=>request("/api/v1/me/"+path,{method,headers:h,body:JSON.stringify(payload)});
 const input={...academicProfile,label:"My marks",grade:"Grade 12",examStage:"Final NSC results"};
 const saved=await write("profiles",{...input,preferences:{theme:"dark"}});
 assert.equal(saved.status,201);
 const id=(await saved.json()).data.id;
 assert.equal((await write("profiles",{...input,id},"PATCH",{...headers,"oai-authenticated-user-email":"other-profile@example.test"})).status,404);
 assert.equal((await write("profiles",{...input,id},"PATCH")).status,200);
 assert.equal((await write("funding-watches",{filters:{q:"engineering"}})).status,201);
 assert.equal((await write("favourites",{itemType:"programme",itemId:"cc-nwu-potchefstroom-chemical-contact-2027"})).status,201);
 const data=await (await request("/api/v1/me/export",{headers})).json();
 assert.equal(data.academicProfiles[0].preferences.theme,"dark");
 assert.equal(data.favourites.length,1);
 assert.equal(data.fundingWatches.length,1);
 assert.equal(data.subscriptions.length,0);
 assert.equal((await request("/api/v1/me/features/editable_pdf_drafts",{headers})).status,403);
 assert.equal((await request("/api/v1/me/features/toString",{headers})).status,404);
});

test("library operations filter the provincial catalogue and track only fixed topics", async () => {
  const { parseHTML } = await import("linkedom");
  const release = renderFixture.load("lib/resources/catalogue.ts").resources;
  const { resourceCoverage } = renderFixture.load("lib/resources/coverage.ts");
  const stats = resourceCoverage(release);
  assert.deepEqual([stats.total, stats.pairs, stats.directories, stats.assets], [85, 18, 19, 72]);
  assert.equal(stats.breakdowns.Province.length, 9);
  assert.equal(stats.breakdowns.Language.length, 11);
  const paper = release.find((r) => r.type === "Past paper set");
  assert.equal(resourceCoverage([{ ...paper, assets: [] }]).incomplete[0].id, paper.id);
  async function resultPaths(query) {
    const doc = parseHTML(await (await request("/resources?" + query)).text()).document;
    return [...doc.querySelectorAll(".resource-card h3 a")].map((a) => a.getAttribute("href"));
  }
  assert.deepEqual(await resultPaths("language=Setswana&level=Grade+3&format=PDF&type=Workbook"),
    ["/resources/dbe-2026-grade-3-setswana-book-1"]);
  assert.deepEqual((await resultPaths("province=Limpopo&year=2027")).sort(),
    ["/resources/ul-2027-undergraduate-prospectus", "/resources/univen-2027-undergraduate-prospectus"]);
  const accounting = parseHTML(await (await request("/resources/dbe-nsc-2025-nov-accounting-paper-1")).text()).document;
  assert.equal(accounting.querySelectorAll(".resource-asset-list li").length, 3);
  const demand = (topic, origin = "http://localhost") => request("/api/v1/resources/demand", {
    method: "POST", headers: { origin, "sec-fetch-site": "same-origin", "Content-Type": "application/json" },
    body: JSON.stringify({ topic }),
  });
  assert.equal((await demand("private name@example.test")).status, 422);
  assert.equal((await demand("Tourism", "https://example.org")).status, 403);
  for (const topic of ["tourism", "Tourism"]) assert.equal((await demand(topic)).status, 204);
  assert.deepEqual(renderFixture.sqlite.prepare("SELECT topic,count FROM library_demand").all().map((r) => ({...r})),
    [{ topic: "Tourism", count: 2 }]);
});

test("library operations stage a validated batch once, then review, withdraw and restore with an audit history", async () => {
  const api = "/api/admin/resource-library";
  const staff = "synthetic-batch-editor@example.test";
  await grantResourceEditor(staff, "content_admin");
  const viewer = "synthetic-batch-viewer@example.test";
  await grantResourceEditor(viewer, "data_reviewer");
  const run = (body, status = 200, email = staff) => contributionCommand(api, email, body, status);
  const access = await request(api, { headers: identity(otherContributor) });
  assert.equal(access.status, 403);
  assert.equal((await request(api)).status, 401);
  const panel = await request("/admin/resource-library", { headers: identity(staff) });
  assert.match(panel.headers.get("cache-control") ?? "", /private.*no-store/);
  assert.match(await panel.text(), /Preview batch/);
  const data = await request(api, { headers: identity(viewer) });
  assert.equal(data.status, 200);
  assert.ok((await data.json()).data.health.length >= 117);
  await run({ action: "check", url: "https://www.ufs.ac.za/unknown" }, 422);
  const row = {
    title: "Synthetic prospectus for intake checks", format: "publisher-pdf", type: "Prospectus", collection: "prospectuses",
    publisher: "University of the Free State", institution: "University of the Free State", year: "2027",
    summary: "Synthetic admissions information for testing only.", sourceUrl: "https://www.ufs.ac.za/fixture-prospectus.pdf",
  };
  const rows = [row, { ...row, sourceUrl: row.sourceUrl + "?utm_source=test" }, { ...row, year: "" },
    { ...row, sourceUrl: "https://example.org/guide" }, { ...row, sourceUrl: "https://www.ul.ac.za/admissions/undergraduate-studies/" },
    { ...row, sourceUrl: row.sourceUrl + "?token=private" }];
  await run({ action: "preview", rows }, 403, viewer);
  await run({ action: "preview", rows: Array(26).fill(row) }, 422);
  const count = () => renderFixture.sqlite.prepare("SELECT COUNT(*) AS n FROM resource_contributions").get().n;
  const before = count();
  const { preview, items } = await run({ action: "preview", rows });
  assert.equal(count(), before);
  assert.deepEqual(items.slice(0, 2).map((r) => r.result), ["Ready", "Duplicate in this batch."]);
  assert.ok(items.slice(2).every((r) => r.result !== "Ready"));
  await run({ action: "stage", rows: [row], preview }, 409);
  const results = await Promise.all([1, 2].map(() => run({ action: "stage", rows, preview })));
  const staged = results.flatMap((batch) => batch.items.filter((r) => r.id));
  assert.equal(staged.length, 1);
  assert.equal(count(), before + 1);
  assert.ok((await run({ action: "preview", rows })).items.every((r) => r.result !== "Ready"));
  const review = (r, action, details = {}, status = 200) => reviewResource(r, action, details, status, staff);
  const record = await review({ id: staged[0].id, revision: 1 }, "start");
  const path = "/resources/" + record.resourceId;
  assert.equal((await request(path)).status, 404);
  await review(record, "request_changes", { feedback: "No public contributor" }, 409);
  const published = await review(record, "publish", verified);
  assert.match(await (await request(path)).text(), /Editor reviewed/);
  assert.equal(renderFixture.sqlite.prepare("SELECT 1 FROM resource_contribution_ledger WHERE contribution_id=?").get(record.id), undefined);
  await review(published, "withdraw_link", verified, 422);
  const hidden = await review(published, "withdraw_link", { ...verified, reason: "incorrect" });
  assert.equal((await request(path)).status, 404);
  await review(hidden, "restore", verified);
  assert.equal((await request(path)).status, 200);
  assert.deepEqual(renderFixture.sqlite.prepare("SELECT action FROM resource_contribution_events WHERE contribution_id=? ORDER BY rowid")
    .all(record.id).map((r) => r.action), ["import", "start", "publish", "withdraw_link", "restore"]);
});

test("rebuilt study PDFs stay private, require review, earn one award and respect immediate withdrawal", async () => {
  const { PDFDocument } = await import("pdf-lib");
  const copies = new Map();
  env.BUCKET = {
    put: async (key, bytes) => { copies.set(key, new Uint8Array(bytes)); },
    get: async (key) => copies.has(key) ? { arrayBuffer: async () => copies.get(key).slice().buffer } : null,
    delete: async (key) => { copies.delete(key); },
  };
  const student = "synthetic-pdf-student@example.test";
  const staff = "synthetic-pdf-reviewer@example.test";
  await grantResourceEditor(staff, "content_admin");
  const form = await request("/resources/contribute/pdf", {headers:identity(student)});
  assert.match(await form.text(), /Share a study PDF/);
  const meta = { attested:true, consent:"page-copy-v1", title:"Synthetic worked calculations", summary:"Practice solving equations and checking units.",
    subject:"Mathematics", level:"Grade 10", language:"English", type:"Study guide" };
  const { headerBytes, pageBytes, pageMediaType } = renderFixture.load("lib/resources/page-format.ts");
  const send = async (options = {}) => {
    const payload = new Uint8Array(headerBytes + 2*pageBytes).fill(255);
    payload.fill(32,0,headerBytes);
    payload.set(new TextEncoder().encode(JSON.stringify({...meta,...options.fields})));
    if (!options.blank) {
      payload.fill(options.colour ?? 0,headerBytes+30,headerBytes+12000);
      payload.fill(0,headerBytes+pageBytes+12,headerBytes+pageBytes+100);
    }
    const response = await request("/api/v1/me/resource-pages", {method:"POST",body:payload,headers:{
      ...identity(options.email ?? student), origin:"http://localhost", "sec-fetch-site":"same-origin",
      "content-type":pageMediaType, "content-length":String(payload.length), ...options.headers,
    }});
    const result = await response.json();
    assert.equal(response.status,options.status ?? 200,JSON.stringify(result));
    return result.data ?? result.error;
  };
  await send({status:403,headers:{origin:"https://example.org"}});
  await send({status:401,headers:{"oai-authenticated-user-email":""}});
  await send({status:413,headers:{"content-length":"999999999"}});
  await send({status:415,headers:{"content-type":"application/pdf"}});
  await send({status:422,fields:{attested:false}});
  await send({status:422,blank:true});
  assert.equal(copies.size,0);
  const { parseHTML } = await import("linkedom");
  const studyCounts = async () => parseHTML(await (await request("/product")).text()).document.querySelector("#study").textContent;
  const uploadSearch = async () => parseHTML(await (await request("/resources?q=Synthetic+worked+calculations")).text()).document.querySelectorAll(".resource-card").length;
  const beforeUpload = await studyCounts();
  const {id} = await send();
  assert.equal(await studyCounts(), beforeUpload);
  assert.equal(await uploadSearch(), 0);
  assert.equal((await send()).id,id);
  await send({status:409,email:otherContributor});
  assert.equal(copies.size,1);
  const privatePath = "/api/admin/resource-library/copy?id="+id;
  const path = "/resources/community-"+id;
  const copy = path + "/copy";
  assert.equal((await request(copy)).status,404);
  assert.equal((await request(privatePath,{headers:identity(otherContributor)})).status,403);
  const inspection = await request(privatePath,{headers:identity(staff)});
  assert.equal(inspection.status,200);
  assert.match(inspection.headers.get("cache-control"),/private.*no-store/);
  const pdf = await PDFDocument.load(await inspection.arrayBuffer());
  assert.equal(pdf.getPageCount(),2);
  assert.equal(pdf.getTitle(),undefined);
  const review = (record, action, details = {}, status = 200) => reviewResource(record, action, details, status, staff);
  const item = await review({id,revision:1},"start");
  assert.equal(item.document,true);
  await review(item,"publish",verified,422);
  const checks = {...verified,pagesVerified:true};
  const [key,original] = copies.entries().next().value;
  copies.set(key,new Uint8Array([42]));
  await review(item,"publish",checks,409);
  copies.set(key,original);
  assert.equal(await studyCounts(), beforeUpload);
  assert.equal(await uploadSearch(), 0);
  const published = await review(item,"publish",checks);
  assert.notEqual(await studyCounts(), beforeUpload);
  assert.equal(await uploadSearch(), 1);
  await review(item,"publish",checks,409);
  assert.match(await (await request(path)).text(),/Download PDF/);
  const file = await request(copy+"?download=1");
  assert.equal(file.status,200);
  assert.match(file.headers.get("content-disposition"),/attachment/);
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()),original);
  const hidden = await review(published,"withdraw_link",{...verified,reason:"incorrect"});
  assert.equal(await studyCounts(), beforeUpload);
  assert.equal(await uploadSearch(), 0);
  assert.equal((await request(copy)).status,404);
  const restored = await review(hidden,"restore",checks);
  assert.equal((await request(copy)).status,200);
  const points = renderFixture.sqlite.prepare("SELECT SUM(points) AS n FROM resource_contribution_ledger WHERE contribution_id=?").get(id);
  assert.equal(points.n,10);
  await contributionCommand(contributionApi,student,{action:"withdraw",id,revision:restored.revision});
  assert.equal((await request(copy)).status,404);
  assert.equal((await request(privatePath,{headers:identity(staff)})).status,404);
  const mcp = async (email, name) => {
    const response = await request("/mcp",{method:"POST",headers:{...identity(email),"content-type":"application/json"},
      body:JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name,arguments:{}}})});
    return (await response.json()).result;
  };
  assert.equal((await mcp(student,"library_monitor_run")).isError,true);
  const visibility = await mcp(staff,"library_monitor_overview");
  assert.equal(JSON.parse(visibility.content[0].text).storageEnabled,true);
  const saved = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response(null,{status:404});
    const run = await mcp(staff,"library_monitor_run");
    const result = JSON.parse(run.content[0].text);
    assert.equal(result.removed,1);
    assert.equal(result.storageVerified,true);
    assert.equal(result.results.length,4);
    assert.equal(new Set(result.results.map(r=>r.host)).size,4);
    assert.equal(result.overview.totals.attempts,4);
    assert.equal(copies.size,0);
  } finally { globalThis.fetch=saved; delete env.BUCKET; }
});

test("November papers link to the same sitting and distinguish missing supplementary material", async () => {
  const { parseHTML } = await import("linkedom");
  const { examGaps, examChecklist } = renderFixture.load("lib/resources/study.ts");
  const { resources } = renderFixture.load("lib/resources/catalogue.ts");
  assert.equal(examChecklist.length, 14);
  const gaps = examGaps(resources);
  assert.deepEqual(gaps.map(x => x.subject), ["Geography", "Geography"]);
  assert.ok(gaps.every(row => row.missing.length === 1 && row.missing[0].includes("maps")));
  const id = "dbe-nsc-2025-nov-accounting-paper-2";
  const rest = resources.filter(r => r.id !== id);
  assert.equal(examGaps(rest).find(x => x.id === id).listed, false);
  const paper = resources.find(r => r.id === id);
  assert.deepEqual(examGaps([...rest, { ...paper, assets: paper.assets.slice(0, 1) }])
    .find(x => x.id === id).missing, ["Memo", "Answer book"]);
  for (const subject of ["accounting", "business-studies", "geography"]) {
    const base = "/resources/dbe-nsc-2025-nov-" + subject + "-paper-";
    const doc = parseHTML(await (await request(base + "2")).text()).document;
    assert.equal(doc.querySelector(".exam-sibling").getAttribute("href"), base + "1");
    const urls = [...doc.querySelectorAll(".resource-asset-list a")].map(a => new URL(a.getAttribute("href")));
    assert.equal(urls.length, subject === "accounting" ? 3 : 2);
    assert.ok(urls.every(u => u.hostname === "www.education.gov.za" && decodeURIComponent(u.pathname).includes("P2 Nov 2025")));
    if (subject === "geography") assert.match(doc.querySelector(".resource-access-note").textContent, /2529CC/);
  }
  const results = parseHTML(await (await request("/resources?q=matric+accounting+p2+memo")).text()).document;
  assert.equal(results.querySelector(".resource-card h3 a").getAttribute("href"), "/resources/" + id);
});

test("the workbook index covers the published grade, subject and language combinations", () => {
  const { workbookSelection, grades, languages } = renderFixture.load("lib/resources/study.ts");
  assert.equal(languages.length, 11);
  const rows = grades.flatMap(g => languages.flatMap(language => workbookSelection(g, language).rows));
  assert.equal(rows.length, 102);
  assert.equal(new Set(rows.map(r => r.heading + r.name)).size, 102);
  assert.ok(rows.every(r => Number(r.mb) > 0));
  assert.ok(rows.filter(r => r.name === "English FAL").every(r => r.subject === "Literacy"));
  assert.deepEqual(workbookSelection("toString", "__proto__"), workbookSelection("1", "English"));
});

test("the workbook finder carries library filters to an accessible DBE index without loading files", async () => {
  const { parseHTML } = await import("linkedom");
  const { workbookPath } = renderFixture.load("lib/resources/study.ts");
  const doc = parseHTML(await (await request("/resources?level=Grade+2&language=Setswana&type=Workbook")).text()).document;
  const url = workbookPath + "?grade=2&language=Setswana#workbooks";
  assert.ok([...doc.querySelectorAll(".resource-card h3 a")].some(a => a.getAttribute("href") === url));
  const page = parseHTML(await (await request(url.split("#")[0])).text()).document;
  const finder = page.querySelector("#workbooks");
  assert.equal(finder.querySelectorAll("label select").length, 2);
  assert.equal(finder.querySelectorAll("ul li").length, 3);
  assert.match(finder.textContent, /78.41 MB/);
  assert.match(finder.textContent, /26.49 MB/);
  assert.equal(finder.querySelectorAll("iframe,embed,object").length, 0);
  for (const a of finder.querySelectorAll("ul li a")) {
    assert.match(a.getAttribute("aria-label"), /Grade 2: .* in Setswana/);
    assert.ok(a.getAttribute("href").endsWith(encodeURIComponent(a.closest("li").querySelector("strong").textContent)));
  }
});

test("Stage 02 · isolated staff draft, six audiences, real actions, conflict, outage and restore",async()=>{
  const {parseHTML}=await import("linkedom");
  const db=renderFixture.sqlite,path="/api/admin/plans",companion="/api/v1/me/application-companion",pairing="paired_application_companion";
  const editor="synthetic-editor2@example.test",owner="synthetic-owner2@example.test",tester="test2@example.test",viewer="read2@example.test";
  const staff=[[editor,"admin"],[owner,"super_admin"],[tester,"support_admin"],[viewer,"analyst"]];
  for(const [email,role] of staff)await grantResourceEditor(email,role);
  const user=async(email,plan="free")=>{
    const {data}=await (await request("/api/v1/me",{headers:identity(email)})).json();
    if(plan!=="free")event(data.user.id,plan);
    return data.user.id;
  };
  const event=(ownerId,plan,status="active",expires=null)=>db.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,expires_at,created_at,revision) VALUES (?,?,?,?,?,?,'fixture')")
    .run(crypto.randomUUID(),ownerId,plan,status,expires,new Date().toISOString());
  const post=(url,value,email,extra={})=>request(url,{method:"POST",headers:{...identity(email),origin:"http://localhost","Content-Type":"application/json",...extra},body:JSON.stringify(value)});
  const call=(value,email=editor)=>post(path,{reason:"Check fictional pairing on Pro",...value},email);
  const status=async (response,code)=>{const data=await response.json();assert.equal(response.status,code,JSON.stringify(data.error));return data.data;};
  const state=()=>request(path,{headers:identity(viewer)}).then(r=>status(r,200));
  const pair=()=>({action:"pair",deviceId:crypto.randomUUID(),name:"Fixture only",deviceKey:"c".repeat(64),consent:true});
  const grant=(id,feature,plan,expiry=null)=>db.prepare("INSERT INTO feature_grants(id,owner_id,feature,plan,source,expires_at) VALUES(?,?,?,?,'synthetic',?)")
    .run(crypto.randomUUID(),id,feature,plan,expiry);
  const read=async(url,headers={})=>{
    const res=await request(url,{headers});
    assert.equal(res.status,200,url);
    assert.match(res.headers.get("cache-control"),/no-store/);
    return parseHTML(await res.text()).document;
  };
  const headersFor=t=>t==="guest"?{}:identity("stage02-"+t+"@example.test");
  const learners={};
  for(const tier of ["free","plus","pro","ultra"]) learners[tier]=await user("stage02-"+tier+"@example.test",tier);
  const existing=learners.pro,proEmail="stage02-pro@example.test";
  const specific="specific@example.test",sponsor="sponsor@example.test";
  grant(await user(specific),pairing,null);
  const sponsored=await user(sponsor);grant(sponsored,null,"pro");
  const marker="synthetic-private-marker";
  db.prepare("INSERT INTO resource_bookmarks VALUES(?,?,?)").run(existing,marker,"today");
  const protectedData=()=>JSON.stringify(["resource_bookmarks","academic_profiles","feature_grants","learner_application_profiles","application_records"].map(t=>db.prepare("SELECT * FROM "+t).all()));
  const before=protectedData();
  const base=await state();
  assert.equal(base.head,0);
  const rules=structuredClone(base.active.policy.rules);
  rules[pairing].minimumPlan="pro";
  const edit={head:0,action:"draft",rules};
  assert.equal((await request(path)).status,401);
  assert.equal((await request(path,{headers:identity(proEmail)})).status,403);
  for(const email of [proEmail,viewer,tester])assert.equal((await call(edit,email)).status,403);
  assert.equal((await post("/api/plan-preview",{mode:"pro"},viewer)).status,403);
  assert.equal((await post(path,edit,owner,{origin:"https://wrong.test"})).status,403);
  for(const [id,fields] of [["course_comparison",{status:"preview"}],["shortlist_change_monitor",{status:"available"}],["portal_assisted_fill",{status:"preview"}],[pairing,{status:"available"}],
    ["account_data_controls",{unassigned:true}],["aps_calculator",{minimumPlan:"plus"}],["course_comparison",{unassigned:true}],
    ["calendar_export",{minimumPlan:"plus"}],[pairing,{dependsOn:[pairing]}],[pairing,{route:"/unauthorised"}]]){
    const invalid=structuredClone(rules);Object.assign(invalid[id],fields);
    await status(await call({...edit,rules:invalid}),422);
  }
  const saves=await Promise.all([call(edit,editor),call(edit,owner)]);
  assert.deepEqual(saves.map(r=>r.status).sort(),[200,409]);
  const draft=await state();
  assert.equal(draft.head,1);assert.equal(draft.active.sequence,0);
  const publish={action:"publish",head:1,source:1};
  for(const email of [editor,tester,viewer,proEmail])await status(await call(publish,email),403);
  await status(await call({...publish,reason:""} ,owner),422);
  const preview=async(mode,pin)=>{
    const r=await post("/api/plan-preview",{mode,draft:pin},tester);
    assert.equal(r.status,200);
    return {...identity(tester),cookie:r.headers.get("set-cookie").split(";")[0]};
  };
  const exit=async h=>assert.equal((await post("/api/plan-preview",{mode:"exit"},tester,h)).status,200);
  const checkViews=async(h,revision,min,allowed,guest=false)=>{
    const product=await read("/product",h);
    const row=product.querySelector('[data-tool="'+pairing+'"]');
    assert.ok(row);
    assert.equal(row.closest("[data-policy]").dataset.policy,revision);
    assert.equal(row.dataset.minimum,min);
    assert.equal(row.dataset.decision,allowed?"ALLOWED":guest?"AUTH_REQUIRED":"PREVIEW_REQUIRED");
    assert.match(row.textContent,/fictional practice/);
    const action=row.querySelector('a[href="/applications/assistant?view=pair"]');
    assert.equal(!!action,allowed);
    const filtered=await read("/product?goal=apply&plan="+min+"&status=preview",h);
    assert.equal(filtered.querySelectorAll('[data-tool="'+pairing+'"]').length,1);
    assert.equal(filtered.querySelectorAll('[data-tool="portal_assisted_fill"]').length,0);
    const pricing=await read("/pricing",h);
    assert.equal(pricing.querySelector("[data-policy]").dataset.policy,revision);
    assert.equal(pricing.querySelector("#feature-"+pairing).closest(".pricing-feature-groups").id,"features-"+min);
    assert.deepEqual([...pricing.querySelectorAll(".pricing-price strong")].map(el=>el.textContent),["R0","R29","R49","R89"]);
    const guide=await read("/product/application-tracker",h);
    assert.equal(guide.querySelector('[data-feature="'+pairing+'"]').dataset.min,min);
    assert.equal(guide.querySelector('[data-feature="portal_assisted_fill"]').dataset.decision,"PLANNED");
    const api=await request("/api/v1/me/features/"+pairing,{headers:h});
    assert.equal(api.status,allowed?200:guest?401:403);
    assert.equal(api.headers.get("x-plan-revision"),revision);
    if(!guest){
      const account=await read("/account/plan",h);
      assert.equal(account.querySelector("[data-policy]").dataset.policy,revision);
      assert.equal(!!account.querySelector('a[data-feature="'+pairing+'"]'),allowed);
      const assistant=await read(action?.getAttribute("href")??"/applications/assistant",h);
      assert.equal(assistant.querySelector("[data-pairing]").dataset.pairing,String(allowed));
    }
    console.log("SURFACES",revision,min,guest?"guest":allowed?"eligible":"ineligible");
  };
  await checkViews(headersFor("pro"),"v44.0","ultra",false);
  for(const mode of audiences){
    const h=await preview(mode,1);
    await checkViews(h,"draft.1","pro",["pro","ultra","inspection"].includes(mode),mode==="guest");
    assert.equal((await post(companion,pair(),tester,h)).status,403);
    assert.equal((await post(path,publish,tester,h)).status,403);
    if(mode!=="guest"){
      const dashboard=await read("/dashboard",h);
      assert.equal(dashboard.querySelector("[data-policy]").dataset.policy,"draft.1");
      assert.match(dashboard.querySelector(".cc-upgrade").textContent,new RegExp((mode==="pro"?5:["ultra","inspection"].includes(mode)?11:0)+" limited previews"));
    }
    await exit(h);
  }
  const pinned=await preview("pro",1);
  db.exec("UPDATE plan_previews SET expires_at='2000-01-01'");
  assert.equal((await request("/api/v1/me/features/"+pairing,{headers:pinned})).status,401);await exit(pinned);
  const active=await status(await call(publish,owner),200);
  assert.equal(active.active.sequence,2);assert.equal(active.draft,null);
  await status(await call(publish,owner),409);
  const publishedMatrix=(await read("/admin/plans",identity(editor))).querySelector(".pr");
  assert.equal(publishedMatrix.dataset.policy,"v44.2");
  // The immutable 47-ID v44 reference differs at five comparisons, three scenario releases, four calendar tools and four alert previews.
  assert.match(publishedMatrix.textContent,/Historical v44 check · 27 of 47/);
  assert.match(publishedMatrix.textContent,/Published assignments · 48 of 49/);
  for(const [i,mode] of audiences.entries()){
    const h=mode==="inspection"?await preview(mode):headersFor(mode);
    let allowed=0,count=0;
    for(const id of Object.keys(moved)){
      const res=await request("/api/v1/me/features/"+id+"?plan=ultra",{headers:h});
      assert.equal(res.status,expected(mode,id,moved).code,mode+id);
      assert.equal(res.headers.get("x-plan-revision"),"v44.2");
      allowed+=Number(res.ok);count++;
    }
    assert.deepEqual([count,allowed],[movedTotals.size,movedTotals.allowed[i]]);
    const eligible=["pro","ultra","inspection"].includes(mode);
    await checkViews(h,"v44.2","pro",eligible,mode==="guest");
    const response=await post(companion,pair(),"stage02-"+mode+"@example.test",mode==="guest"?{"oai-authenticated-user-email":""}:h);
    assert.equal(response.status,mode==="guest"?401:mode==="inspection"?403:eligible?200:403);
    if(mode==="inspection")await exit(h);
  }
  const paired=pair();await status(await post(companion,paired,proEmail),200);
  const sample=await status(await post(companion,{action:"simulation",kind:"course"},proEmail),200);
  const permission=await status(await post(companion,{action:"grant",planId:sample.id,deviceId:paired.deviceId,simulation:"course",keys:["givenNames"],sharingConsent:true,syntheticOnly:true},proEmail),200);
  const redeem=()=>post("/api/v1/application-companion/redeem",{grant:permission.grant,deviceId:paired.deviceId,url:permission.adapter.url,fingerprint:permission.adapter.fingerprint,consent:true,keys:permission.keys},proEmail,{authorization:"Bearer "+paired.deviceKey});
  assert.equal((await status(await redeem(),200)).submittedToProvider,false);assert.equal((await redeem()).status,403);
  await status(await post(companion,pair(),specific),200);
  const restore={head:2,action:"restore",source:0,reason:"Restore original Ultra threshold"};
  await status(await call(restore,editor),403);
  db.exec("CREATE TRIGGER interrupt BEFORE INSERT ON retained_features BEGIN SELECT RAISE(ABORT,'interrupted'); END;");
  await status(await call(restore,owner),503);
  assert.equal((await state()).head,2);
  db.exec("DROP TRIGGER interrupt");
  const restored=await status(await call(restore,owner),200);
  assert.equal(restored.active.sequence,3);assert.deepEqual(restored.active.policy.rules,base.active.policy.rules);
  assert.equal(restored.active.actor,owner);assert.equal(restored.active.source,0);
  assert.equal(before,protectedData());
  assert.equal(JSON.stringify(restored).includes(marker),false);
  const restoredMatrix=(await read("/admin/plans",identity(owner))).querySelector(".pr");
  assert.equal(restoredMatrix.dataset.policy,"v44.3");
  assert.match(restoredMatrix.textContent,/Published assignments · 49 of 49/);
  const h=await preview("pro");
  await checkViews(h,"v44.3","ultra",false);
  assert.equal((await read("/dashboard",h)).querySelector("[data-policy]").dataset.policy,"v44.3");await exit(h);
  await checkViews(headersFor("pro"),"v44.3","ultra",true);
  await status(await post(companion,pair(),proEmail),200);
  await status(await post(companion,pair(),sponsor),200);
  db.prepare("UPDATE feature_grants SET revoked_at='now' WHERE owner_id=?").run(sponsored);
  await status(await post(companion,pair(),sponsor),403);
  const newEmail="late-pro@example.test";await user(newEmail,"pro");
  await checkViews(identity(newEmail),"v44.3","ultra",false);
  await status(await post(companion,pair(),newEmail),403);
  event(existing,"ultra");await status(await post(companion,pair(),proEmail),200);
  event(existing,"plus");await status(await post(companion,pair(),proEmail),403);
  event(existing,"pro");await status(await post(companion,pair(),proEmail),403);
  event(existing,"ultra","active","2001-01-01");await status(await post(companion,pair(),proEmail),403);
  await status(await post(companion,pair(),specific),200);
  db.prepare("UPDATE feature_grants SET expires_at='2000-01-01' WHERE feature=?").run(pairing);
  await status(await post(companion,pair(),specific),403);
  db.exec("ALTER TABLE plan_revisions RENAME TO offline_revisions");
  try{
    await status(await post(companion,pair(),"stage02-ultra@example.test"),503);
    assert.equal((await request("/api/v1/me/features/aps_calculator")).status,200);
    await status(await call(restore,owner),503);
  } finally{db.exec("ALTER TABLE offline_revisions RENAME TO plan_revisions");}
  await status(await post(companion,pair(),"stage02-ultra@example.test"),200);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM plan_revisions").get().n,3);
  console.log("JOURNAL",JSON.stringify(db.prepare("SELECT sequence,action,actor,base,source,reason FROM plan_revisions").all()));
});

test("Stage 02 · Product links, profile support and approved local PDF processing",async()=>{
  const {parseHTML}=await import("linkedom");
  const {PDFDocument}=await import("pdf-lib");
  const db=renderFixture.sqlite, path="/api/v1/me/application-companion";
  const plan={action:"plan",selection:{type:"institution",id:"wits"},choices:[],choiceConfirmed:false,resultConfirmed:false,answers:{}};
  for(const tier of ["guest","free","plus","pro","ultra"]){
    const email="pack-fixture-"+tier+"@example.test";
    const headers={origin:"http://localhost","Content-Type":"application/json",...tier==="guest"?{}:identity(email)};
    if(tier!=="guest"){
      const account=(await (await request("/api/v1/me",{headers})).json()).data.user.id;
      if(tier!=="free")db.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES (?,?,?,'active',?,'fixture')").run(crypto.randomUUID(),account,tier,new Date().toISOString());
    }
    const doc=parseHTML(await (await request("/product",{headers})).text()).document;
    assert.equal(doc.querySelectorAll("[data-tool]").length,reviewed.size);
    const save=body=>request(path,{method:"POST",headers,body:JSON.stringify(body)});
    for(const id of ["editable_pdf_drafts","reusable_preparation_packs"]){
      const row=doc.querySelector('[data-tool="'+id+'"]'),a=row.querySelector('a.tf-open[href^="/applications/assistant"]');
      assert.equal(!!a,tier==="ultra");
      const denied=tier==="guest"?401:403;
      const check=await request("/api/v1/me/features/"+id,{headers});
      assert.equal(check.status,tier==="ultra"?200:denied);
      if(!a){
        assert.equal(row.dataset.action,"locked");
        assert.ok(row.querySelector('a[href="/applications/simulation?kind=course"]'));
        if(id==="reusable_preparation_packs")assert.equal((await save(plan)).status,denied);
        continue;
      }
      const destination=a.getAttribute("href");
      assert.equal(destination,id==="editable_pdf_drafts"?"/applications/assistant?view=pdf":"/applications/assistant");
      const assistant=parseHTML(await (await request(destination,{headers})).text()).document;
      assert.ok(assistant.querySelector('[data-packs=true][data-pdf=true]'));
      if(id==="editable_pdf_drafts"){
        const sample=await save({action:"simulation",kind:"course"});
        assert.equal(sample.status,200);
        const snapshot=(await (await request(path,{headers})).json()).data.plans[0].snapshot;
        const pdf=await PDFDocument.create();pdf.addPage();pdf.getForm().createTextField("ApplicantName");
        const {fillPdf}=renderFixture.load("lib/applications/assisted/pdf.ts");
        const result=await fillPdf(await pdf.save(),{ApplicantName:snapshot.profile.givenNames});
        assert.equal((await PDFDocument.load(result)).getForm().getTextField("ApplicantName").getText(),"Demo");
      }else{
        assert.equal((await save(plan)).status,409);
        const profile={givenNames:"Synthetic",surname:"Example",dateOfBirth:"1998-04-12",ageGroup:"adult",citizenship:"South African",identityType:"provide_at_source",contactEmail:email,mobile:"+27820000000",addressLine:"Synthetic address",city:"Test city",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",previousStudy:"none",consentToStore:true};
        assert.equal((await request("/api/v1/me/application-profile",{method:"PUT",headers,body:JSON.stringify({profile,complete:true})})).status,200);
        assert.equal((await save({...plan,selection:{type:"institution",id:"no-such-fixture"}})).status,404);
        const guide=parseHTML(await (await request("/apply?type=institution&id=wits",{headers})).text()).document;
        const link=guide.querySelector('a[href^="/applications/assistant?"]');
        assert.ok(link);assert.equal((await request(link.getAttribute("href"),{headers})).status,200);
        const saved=await save(plan);
        assert.equal(saved.status,200);
        assert.equal((await saved.json()).data.realPortalSupport,"guided_only_pending_validation");
      }
    }
    assert.equal(doc.querySelector('[data-tool=official_deadlines] a').getAttribute("href"),"/application-deadlines");
    assert.equal((await request("/application-deadlines",{headers})).status,200);
    assert.equal((await request("/api/v1/me/features/portal_assisted_fill",{headers})).status,403);
  }
});

test("Stage 03 · follow Product discovery links and direct actions with guest, Free, active, expired and read-only admin identities",async()=>{
  const {parseHTML}=await import("linkedom");
  const db=renderFixture.sqlite;
  const nursing="/courses/cc-up-prinshof-nursing-2027";
  const trade="/courses/cc-ncr-namaqualand-welder-2027";
  const studyTools={course_catalogue:"/courses",institution_directory:"/institutions",career_explorer:"/careers",career_interest_match:"/career-matcher",learner_guides:"/guides"};
  const guestPath="/courses?q=nursing&field=health-sciences&province=Gauteng";
  const admin={"oai-authenticated-user-email":"stage-three-admin@example.test"};
  const preview=async(mode,cookie="")=>request("/api/plan-preview",{method:"POST",headers:{...admin,origin:"http://localhost","Content-Type":"application/json",cookie},body:JSON.stringify({mode})});
  let cookie="";
  for(const mode of ["guest","free","ultra","expired","inspection"]){
    const headers=mode==="guest"?{}:{"oai-authenticated-user-email":"study-"+mode+"@example.test"};
    if(mode==="ultra"||mode==="expired"){
      const id=(await (await request("/api/v1/me",{headers})).json()).data.user.id;
      db.prepare("insert into subscription_events(event_id,owner_id,plan,status,created_at,revision) values (?,?,?,?,?,?)")
        .run("study-"+mode,id,"ultra",mode==="expired"?"expired":"active","2026-12-12","synthetic");
    }
    if(mode==="inspection"){
      assert.equal((await preview(mode)).status,403);
      db.prepare("update user_accounts set role='admin' where email=?").run(admin["oai-authenticated-user-email"]);
      const enter=await preview(mode);assert.equal(enter.status,200);
      cookie=enter.headers.get("set-cookie").split(";")[0];
      Object.assign(headers,admin,{cookie});
    }
    const page=async path=>{
      const res=await request(path,{headers});
      assert.equal(res.status,200,mode+" "+path);
      return parseHTML(await res.text()).document;
    };
    const result=async path=>(await (await request("/api/v1/catalogue/programmes"+path,{headers})).json()).data;
    const product=await page("/product");
    const root=product.querySelector("#study-routes");assert.ok(root,mode);
    assert.match(root.textContent,/38 published offerings/);
    assert.match(root.textContent,/5 providers/);
    assert.equal(root.querySelector("form").getAttribute("action"),"/courses");
    assert.ok(root.querySelector('input[name=q]'));
    const fields=[...root.querySelectorAll(".study-fields a")];
    assert.equal(fields.length,5);
    for(const link of fields){
      const url=new URL(link.getAttribute("href"),"https://fixture.test");
      const checked=await result(url.search);
      assert.equal(checked.total,Number(link.querySelector("b").textContent));
    }
    for(const [feature,href] of Object.entries(studyTools)){
      const link=root.querySelector('.route-tool-links a[href="'+href+'"]');assert.ok(link,feature);
      const launch=product.querySelector('[data-tool="'+feature+'"] .tf-open');
      assert.equal(launch.getAttribute("href"),href);
      if(feature==="learner_guides") assert.ok((await page("/resources")).querySelector(".resource-card"));
      assert.equal((await request("/api/v1/me/features/"+feature,{headers})).status,200,mode+feature);
      const destination=await page(link.getAttribute("href"));
      if(feature==="course_catalogue"){
        const listed=await result("?q=nursing&field=health-sciences&province=Gauteng");
        assert.equal(listed.total,1);
        assert.equal("/courses/"+listed.offerings[0].id,nursing);
        const from=await page(nursing+"?from="+encodeURIComponent(guestPath));
        const back=from.querySelector(".cc-course-breadcrumb a:nth-of-type(2)").getAttribute("href");
        assert.equal(back,"/courses?province=Gauteng&q=nursing&field=health-sciences");
        await page(back);
        assert.equal((await result(new URL(back,"https://fixture.test").search)).total,1);
        assert.ok(from.querySelector('a[href="https://www.up.ac.za/web-office/pdf/generator/study_programmes/67483"]'));
        assert.match(from.querySelector("#entry-requirements").textContent,/Life Sciences/);
        assert.ok(from.querySelector("#check-my-fit form"));
        const tradePage=await page(trade);
        assert.match(tradePage.querySelector("#entry-requirements").textContent,/Matric/);
        assert.equal(tradePage.querySelector("#check-my-fit form"),null);
        assert.match(tradePage.querySelector("#sources").textContent,/Duration · unknown/);
      } else if(feature==="institution_directory"){
        const link=destination.querySelector('a[href="/institutions/northern-cape-rural-tvet-college"]');assert.ok(link);
        const provider=await page(link.getAttribute("href"));
        assert.ok(provider.querySelector('a[href="'+trade+'"]'));
        assert.equal((await result("?institution=northern-cape-rural-tvet")).total,2);
        const spu=await page("/institutions/sol-plaatje-university");
        assert.match(spu.body.textContent,/No intake-specific programme offerings/);
      } else {
        const toGuide=destination.querySelector('a[href^="/product/career-guidance#"]');assert.ok(toGuide,feature);
        const guide=await page(toGuide.getAttribute("href").split("#")[0]);
        assert.match(guide.querySelector("#route-advice").textContent,/Life Sciences/);
        assert.ok(guide.querySelector('.study-gap a[href="https://ncrtvet.com/"]'));
        const chosen=guide.querySelector('#route-advice a[href="'+nursing+'"]');assert.ok(chosen);
        assert.equal((await page(chosen.getAttribute("href"))).querySelector("h1").textContent,"Bachelor of Nursing Science");
      }
    }
    if(mode==="inspection"){
      assert.match(product.body.textContent,/Administrator preview/);
      const write=await request("/api/v1/me/favourites",{headers:{...headers,"Content-Type":"application/json",origin:"http://localhost"},method:"POST",body:JSON.stringify({itemType:"programme",itemId:nursing.slice(9)})});
      assert.equal(write.status,403);
      assert.equal((await preview("exit",cookie)).status,200);
    } else if(mode!=="guest"){
      const list=(await (await request("/api/v1/me",{headers})).json()).data.catalogue;
      assert.equal(list.length,38);
      assert.ok(list.some(r=>r.id===trade.slice(9)));
      assert.equal((await request("/search?q=nursing",{headers})).status,200);
      assert.equal((await request("/api/v1/me/features/editable_pdf_drafts",{headers})).status,mode==="ultra"?200:403);
    }
    console.log("Stage 03 ·",mode,"· 5 tool destinations · 5 field counts · nursing return and trade details");
  }
});

test("Stage 03 · recover from unavailable catalogue without showing a false zero",async()=>{
  const {parseHTML}=await import("linkedom");
  const id="cc-up-prinshof-nursing-2027";
  const db=renderFixture.sqlite;
  const original=db.prepare("SELECT payload_json FROM content_records WHERE id=?").get(id).payload_json;
  try {
    db.prepare("UPDATE content_records SET payload_json=json_remove(payload_json,'$.intakeYear') WHERE id=?").run(id);
    assert.equal((await request("/api/v1/catalogue/programmes")).status,503);
    const page=parseHTML(await (await request("/product?goal=study")).text()).document;
    const panel=page.querySelector("#study-routes");
    assert.match(panel.textContent,/temporarily unavailable/);
    assert.doesNotMatch(panel.textContent,/0 published offerings/);
    assert.ok(panel.querySelector('[role=alert] a'));
  } finally {
    db.prepare("UPDATE content_records SET payload_json=? WHERE id=?").run(original,id);
  }
  const courses=await request("/api/v1/catalogue/programmes?q=nursing");
  assert.equal((await courses.json()).data.total,1);
  const retry=parseHTML(await (await request("/product?goal=study")).text()).document;
  assert.match(retry.querySelector("#study-routes").textContent,/38 published offerings/);
});
