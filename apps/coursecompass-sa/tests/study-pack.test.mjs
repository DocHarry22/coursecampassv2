import test from "node:test";
import assert from "node:assert/strict";
import { parseHTML } from "linkedom";
import { catalogueFixture } from "./catalogue-fixture.mjs";
import { env } from "./cloudflare-workers-mock.mjs";

const fixture = catalogueFixture();
const db = fixture.sqlite;
env.DB = fixture.db;
env.COURSECOMPASS_PROFILE_KEY = Buffer.alloc(32, 8).toString("base64");
const { default: worker } = await import("../dist/server/index.js");
const { resources, getResource } = fixture.load("lib/resources/catalogue.ts");
const { studyPacks, relatedGuides } = fixture.load("lib/resources/packs.ts");
const id = "dbe-nsc-2025-nov-accounting-paper-2";
const resource = getResource(id);
const path = "/resources/study-pack";
const selection = "?grade=Grade+12&subject=Accounting&paper=2&language=English&session=November+2025";
const saved = "/api/v1/me/resource-bookmarks/" + id;
const user = name => ({"oai-authenticated-user-email": "pack-" + name + "@example.test"});
const open = (url, headers = {}, method = "GET", body) => worker.fetch(
  new Request("http://localhost" + url.split("#")[0], { method,
    headers: { accept: "text/html", ...(body && {"content-type":"application/json",origin:"http://localhost"}), ...headers },
    body: body && JSON.stringify(body) }),
  { ASSETS: { fetch: async () => new Response(null, {status:404}) } },
  { waitUntil() {}, passThroughOnException() {} },
);
async function page(url, headers = {}) {
  const result = await open(url, headers);
  assert.equal(result.status, 200, url);
  return parseHTML(await result.text()).document;
}
const progress = { language:"English", completed:["book","paper"] };
const patch = (headers, data = progress) => open(saved, headers, "PATCH", data);
const account = async headers => (await (await open("/api/v1/me",headers)).json()).data.user.id;
const link = (doc, selector) => {
  const anchor = doc.querySelector(selector);
  assert.ok(anchor, selector);
  return anchor.getAttribute("href");
};

test("all reviewed sets use the exact question language, sitting and number, including bilingual memos", () => {
  const packs = resources.flatMap(studyPacks);
  assert.equal(new Set(packs.map(p => p.resource.id)).size, 18);
  assert.equal(packs.length, 26);
  for (const {selection:s, documents:docs, missing, resource:r} of packs) {
    assert.deepEqual(missing, []);
    assert.ok(docs.every(a => r.assets.includes(a) && a.language.includes(s.language) && a.title.includes(s.paper)));
    assert.match(docs[0].title, /^Question paper/);
    assert.match(docs.at(-1).title, /^Memo /);
    if (s.grade !== "Grade 12") assert.equal(s.language,"English");
  }
  for (const patch of [{subject:"Geography"},{session:"June"},{year:2024},{levels:["Grade 11"]},{access:"institution"},{archived:true}]) {
    assert.deepEqual(studyPacks({...resource,...patch}),[]);
  }
  const damaged = {...resource, assets:[resource.assets[0],{...resource.assets[2],title:"Memo 1 (English)"}]};
  assert.deepEqual(studyPacks(damaged)[0].missing, ["Matching memo unavailable","Separate answer book unavailable"]);
  assert.deepEqual(relatedGuides(resources,2026,["North-West University"]),[]);
  assert.deepEqual(relatedGuides(resources,null,["North-West University"]),[]);
});

for (const role of ["guest","free","eligible","expired","suspended"]) {
  test("Study actions from Products and direct routes, " + role, async () => {
    const headers = role === "guest" ? {} : user(role);
    const owner = role === "guest" ? null : await account(headers);
    if (role === "eligible" || role === "expired") {
      db.prepare("INSERT INTO subscription_events(event_id,owner_id,plan,status,created_at,revision) VALUES(?,?,'ultra',?,'2026-12-12','test')")
        .run(role,owner,role === "eligible" ? "active" : "expired");
    }
    if (role === "suspended") db.prepare("UPDATE user_accounts SET status='suspended' WHERE id=?").run(owner);
    const product = await page("/product",headers);
    const study = product.querySelector("#study");
    assert.match(study.textContent,/18 paper sets/);
    assert.match(study.textContent,/7 subjects/);
    assert.match(study.textContent,/85 resources/);
    const hrefs = [...study.querySelectorAll(".study-grid a")].map(a => a.getAttribute("href"));
    const papers = await page(hrefs[0],headers);
    assert.equal(papers.querySelectorAll(".resource-card").length,12);
    const paper = await page(link(papers,".resource-card h3 a"),headers);
    assert.ok(paper.querySelector('.resource-asset-list a[href*="education.gov.za"]'));
    assert.equal(hrefs[1],path);
    const picker = await page(hrefs[1],headers);
    assert.equal(picker.querySelectorAll(".pack-picker label select").length,5);
    const pack = await page(picker.querySelector("form.pack-picker").getAttribute("action").split("#")[0] + selection, headers);
    const files = [...pack.querySelectorAll(".resource-asset-list a")].map(a=>a.getAttribute("href"));
    assert.deepEqual(files,resource.assets.map(a=>a.url));
    assert.match(pack.querySelector("#pack").textContent,/formula sheet/);
    assert.ok(pack.querySelector(".pack-check progress"));
    assert.match(pack.querySelector(".pack-tools").textContent,/Print pack/);
    assert.ok(pack.querySelector('.pack-sources a[href*="2025NovemberExamPapers"]'));
    const pros = await page(hrefs[2],headers);
    const prospectus = await page(link(pros,'.resource-card a[href*="nwu-undergraduate"]'),headers);
    assert.ok(prospectus.querySelector(".resource-asset-list a"));
    const wb = await page(link(study,'nav a[href*="workbooks"]').split("?")[0]+"?grade=2&language=Setswana",headers);
    assert.equal(wb.querySelectorAll('#workbooks a[aria-label*="in Setswana"]').length,3);
    const other = await page(path+selection.replace("Accounting","Geography"),headers);
    assert.match(other.querySelector(".pack-warning").textContent,/Maps missing.*2529CC/);
    const writable = !!owner && role !== "suspended";
    assert.equal((await patch(headers)).status,writable ? 200 : 401);
    assert.equal((await open("/api/v1/me/resource-bookmarks/nwu-undergraduate-prospectus-2027",headers,"PUT")).status,writable ? 200 : 401);
    const replay = await page(path + selection,headers);
    assert.equal(replay.querySelectorAll(".pack-check input[checked]").length,writable ? 2 : 0);
    if (!writable) return;
    const list = await page("/resources/saved",headers);
    const url = link(list,'a[href*="study-pack?"]');
    const resume = await page(url,headers);
    assert.match(resume.querySelector(".pack-check").textContent,/2 of 4 complete/);
    assert.match(resume.querySelector(".pack-tools").textContent,/Saved progress restored/);
    const plan = await page("/account/plan",headers);
    assert.ok(plan.querySelector('a[href="/resources/study-pack"]'));
    assert.ok(plan.querySelector('a[href="/resources"]'));
    const data = await (await open("/api/v1/me/export",headers)).json();
    assert.deepEqual(data.studyPacks[0].completed,progress.completed);
    assert.equal(data.studyPacks[0].resourceId,id);
  });
}

test("private progress rejects invalid or cross-site writes, isolates learners and follows bookmark and account deletion",async()=>{
  const owner = user("free");
  const second = user("other");
  const ownerId = await account(owner);
  assert.equal((await patch({...second,origin:"https://elsewhere.example"})).status,403);
  assert.equal((await patch(second,{...progress,ownerId})).status,422);
  assert.equal((await patch(second,{...progress,language:"Afrikaans"})).status,404);
  assert.equal((await patch(second,{...progress,completed:["maps"]})).status,422);
  assert.equal((await open("/api/v1/me/resource-bookmarks/unisa-old-exam-papers-access",second,"PATCH",progress)).status,404);
  assert.equal((await page(path+selection,second)).querySelectorAll("input[checked]").length,0);
  assert.equal((await page("/resources/saved",second)).querySelector('a[href*="study-pack?"]'),null);
  assert.equal((await open(saved,second,"DELETE")).status,200);
  const count=()=>db.prepare("SELECT COUNT(*) n FROM library_pack_progress WHERE owner_id=?").get(ownerId).n;
  assert.equal(count(),1);
  assert.equal((await open(saved,owner,"DELETE")).status,200);
  assert.equal(count(),0);
  assert.equal((await patch(owner)).status,200);
  assert.equal((await open("/api/v1/me",owner,"DELETE",{confirm:"DELETE MY ACCOUNT"})).status,200);
  assert.equal(count(),0);
});

test("admin simulation keeps public tools readable without reading owner progress or writing",async()=>{
  const admin = user("admin");
  const who = await account(admin);
  db.prepare("UPDATE user_accounts SET role='admin' WHERE id=?").run(who);
  assert.equal((await patch(admin)).status,200);
  const matrix = await page("/admin/plans",admin);
  assert.match(matrix.querySelector("main").textContent,/49 of 49/);
  for (const mode of ["guest","free","plus","pro","ultra","inspection"]) {
    const start = await open("/api/plan-preview",admin,"POST",{mode});
    assert.equal(start.status,200);
    const headers = {...admin,cookie:start.headers.get("set-cookie").split(";")[0]};
    const product = await page("/product",headers);
    const pack = await page(link(product,'#study a[href="/resources/study-pack"]')+selection,headers);
    assert.equal(pack.querySelectorAll(".pack-check input[checked]").length,0);
    assert.ok(pack.querySelector(".resource-asset-list a"));
    assert.equal((await patch(headers)).status,403);
    assert.equal((await open(saved,headers,"PUT")).status,403);
    assert.equal((await open("/api/plan-preview",headers,"POST",{mode:"exit"})).status,200);
  }
});

test("published institution and funding year links use the moderated catalogue",async()=>{
  for (const url of ["/courses/cc-nwu-potchefstroom-chemical-contact-2027","/bursaries/cc-funding-etdp-nwu"]) {
    const doc = await page(url);
    assert.ok(doc.querySelector('a[href="/resources/nwu-undergraduate-prospectus-2027"]'));
    assert.ok(doc.querySelector('a[href="/resources/nwu-external-bursaries-2027"]'));
    assert.equal(doc.querySelector('a[href="/resources/nwu-faculty-yearbooks"]'),null);
  }
  const funza = await page("/bursaries/cc-funding-funza");
  assert.ok(funza.querySelector('a[href="/resources/funza-lushaka-how-to-apply-2027"]'));
  const nsfas = await page("/bursaries/cc-funding-nsfas-bursary");
  assert.ok(nsfas.querySelector('a[href="/resources/nsfas-applications-faq-2027"]'));
});

test("publisher 404 suppresses only that file, keeps the directory and report path and recovers",async()=>{
  const url=resource.assets[2].url;
  db.prepare("INSERT INTO library_source_checks(id,url,host,status,http_code,started_at,retry_at) VALUES('lost',?,'www.education.gov.za','gone',404,'now','later')").run(url);
  for(const route of [path+selection,"/resources/"+id]){
    const doc=await page(route);
    assert.match(doc.querySelector(".resource-asset-list").textContent,/Publisher file unavailable/);
    assert.ok(doc.querySelector('a[href*="kind=report"]'));
    assert.equal(doc.querySelectorAll(".resource-asset-list a").length,2);
    assert.equal(doc.querySelector('a[href="'+url+'"]'),null);
    assert.ok(doc.querySelector('a[href*="2025NovemberExamPapers"]'));
  }
  db.exec("UPDATE library_source_checks SET status='ok' WHERE id='lost'");
  assert.equal((await page(path+selection)).querySelectorAll(".resource-asset-list a").length,3);
  assert.match((await page(path+selection.replace("2025","2023"))).querySelector("#pack").textContent,/No matching study pack/);
});

test("moderation removes hidden materials from totals, search, direct URLs, packs and related courses",async()=>{
  for (const key of [id,"nwu-undergraduate-prospectus-2027"]) {
    db.prepare("INSERT INTO resource_contributions(id,kind,status,resource_id,payload_json,revision,last_event_id,feedback,created_at,updated_at) VALUES(?,'report','published',?,'{}',1,'x','','now','now')").run(key,key);
    db.prepare("INSERT INTO resource_contribution_editions VALUES(?,?,?,?)").run(key,key,'{"kind":"hide"}',"now");
    assert.equal((await open("/resources/"+key)).status,404);
  }
  const product=await page("/product");
  assert.match(product.querySelector("#study").textContent,/17 paper sets/);
  assert.match(product.querySelector("#study").textContent,/83 resources/);
  assert.match((await page(path+selection)).querySelector("#pack").textContent,/No matching study pack/);
  assert.equal((await patch(user("eligible"))).status,404);
  assert.equal((await page("/resources?q=matric+accounting+p2+memo")).querySelector(".resource-card"),null);
  assert.equal((await page("/courses/cc-nwu-potchefstroom-chemical-contact-2027")).querySelector('a[href="/resources/nwu-undergraduate-prospectus-2027"]'),null);
  db.exec("UPDATE resource_contributions SET status='withdrawn'");
  assert.match((await page("/product")).querySelector("#study").textContent,/85 resources/);
});

test("Study honours goal, tier, release and search filters without inflating registered feature counts",async()=>{
  const filtered=await page("/product?goal=resources&plan=free&status=available");
  assert.equal(filtered.querySelectorAll("#study .study-grid a").length,3);
  assert.equal(filtered.querySelectorAll("[data-tool]").length,3);
  for (const query of ["find a prospectus","find past papers and memos","build a study pack","Setswana"]) {
    const results=await page("/product?q="+encodeURIComponent(query));
    assert.ok(results.querySelector("#study a"),query);
    assert.equal(results.querySelectorAll("[data-tool]").length,1,query);
  }
  const none=await page("/product?goal=resources&plan=plus");
  assert.equal(none.querySelector("#study"),null);
  assert.match(none.querySelector(".tf-empty").textContent,/No matching tools/);
});

test("an outage offers retry without stale counts, partial bookmarks or loss of saved progress",async()=>{
  const headers=user("outage");
  const who=await account(headers);
  const original=env.DB.prepare;
  try {
    env.DB.prepare=(sql,...args)=>{
      if (sql.includes("resource_contribution_editions")) throw new Error("Synthetic outage");
      return original(sql,...args);
    };
    assert.match((await page("/product")).querySelector("#study").textContent,/temporarily unavailable/);
    assert.match((await page(path+selection)).querySelector("#pack").textContent,/Try again/);
    assert.match((await page("/resources?q=accounting")).querySelector("main").textContent,/Retry search/);
    assert.equal((await patch(headers)).status,503);
  } finally { env.DB.prepare=original; }
  assert.equal(db.prepare("SELECT COUNT(*) n FROM resource_bookmarks WHERE owner_id=?").get(who).n,0);
  assert.equal((await patch(headers)).status,200);
  db.exec("CREATE TEMP TRIGGER fail_save BEFORE UPDATE ON library_pack_progress BEGIN SELECT RAISE(ABORT,'synthetic failure'); END");
  try {
    assert.equal((await patch(headers,{language:"English",completed:[]})).status,503);
    assert.equal((await page(path+selection,headers)).querySelectorAll(".pack-check input[checked]").length,2);
  } finally { db.exec("DROP TRIGGER fail_save"); }
  assert.equal((await patch(headers,{language:"English",completed:[]})).status,200);
  assert.equal((await page(path+selection,headers)).querySelectorAll(".pack-check input[checked]").length,0);
});
