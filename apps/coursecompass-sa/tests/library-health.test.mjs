import assert from "node:assert/strict";
import test from "node:test";
import { catalogueFixture } from "./catalogue-fixture.mjs";

test("publisher checks sample approved links, classify failures and never follow a redirect", async () => {
  const f = catalogueFixture();
  const { observeSource } = f.load("lib/resources/health.ts");
  const url = "https://www.ul.ac.za/admissions/undergraduate-studies/";
  for (const [code, location, expected] of [
    [302, "/login", "sign_in"], [301, "/new", "moved"], [302, "https://example.org", "blocked"],
    [403, "", "blocked"], [404, "", "gone"], [410, "", "gone"], [503, "", "transient"], [429, "", "transient"],
  ]) {
    let calls = 0;
    const result = await observeSource(url, null, async (target, options) => {
      calls++;
      assert.equal(target, url);
      assert.equal(options.redirect, "manual");
      return new Response(null, { status: code, headers: { location } });
    });
    assert.equal(result.status, expected);
    assert.equal(calls, 1);
  }
  const html = async () => new Response('<input type="password">', {headers: {"content-type":"text/html"}});
  assert.equal((await observeSource(url, null, html)).status, "sign_in");
  assert.equal((await observeSource(url, null, async () => { throw new Error("timeout"); })).status, "transient");
  const pdf = "https://www.uwc.ac.za/files/files/UWC-2027-Application-Guide.pdf";
  assert.equal((await observeSource(pdf, null, async () => new Response("invalid"))).status, "unexpected");
  const fingerprint = (await observeSource(pdf, null, async () => new Response("%PDF-1.4 sample"))).fingerprint;
  assert.match(fingerprint, /^[a-f0-9]{64}$/);
  let calls = 0;
  for (const link of [url + "?new", "https://pastexams.uwc.ac.za/"]) {
    await assert.rejects(observeSource(link, null, () => { calls++; }), { code: "MANUAL_ONLY" });
  }
  assert.equal(calls, 0);
});

test("library health detects stale records, serializes checks and protects change approval", async () => {
  const f = catalogueFixture();
  const { checkPublisher, acceptSourceChange, sourceHealth, recordManualCheck } = f.load("lib/resources/health.ts");
  const resources = f.load("lib/resources/catalogue.ts").resources;
  const user = "synthetic-staff";
  f.sqlite.prepare("INSERT INTO user_accounts(id,email,display_name,created_at,updated_at,last_login_at) VALUES (?,?,?,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)")
    .run(user, "editor@example.test", "Editor");
  const url = "https://www.ul.ac.za/admissions/undergraduate-studies/";
  const now = new Date("2027-03-01T00:00:00Z");
  const restricted = "https://pastexams.uwc.ac.za/";
  const note = "Verified access instructions on the publisher page.";
  await recordManualCheck(user, restricted, note);
  await assert.rejects(recordManualCheck(user, restricted, note), { code: "REVIEW_STALE" });
  await assert.rejects(recordManualCheck(user, url, note), { code: "MANUAL_SOURCE_REQUIRED" });
  assert.equal((await sourceHealth(resources)).find((r) => r.url === restricted).status, "verified_manual");
  const report = async () => (await sourceHealth(resources, now)).find((r) => r.url === url);
  const sample = (text) => async () => new Response("<main>" + text + "</main>", { headers: { "content-type": "text/html" } });
  assert.equal((await report()).overdue, true);
  assert.equal((await checkPublisher(user, url, sample("2027"), now)).status, "ok");
  assert.equal((await report()).overdue, false);
  await assert.rejects(checkPublisher(user, url, sample("2028"), now), { code: "CHECK_COOLDOWN" });
  now.setUTCDate(16);
  assert.equal((await checkPublisher(user, url, sample("2028"), now)).status, "changed");
  const old = await report();
  assert.equal(old.needsReview, true);
  now.setUTCDate(18);
  assert.equal((await checkPublisher(user, url, sample("2028"), now)).status, "changed");
  await assert.rejects(acceptSourceChange(user, old.id, "Stale approval"), { code: "REVIEW_STALE" });
  const id = (await report()).id;
  await acceptSourceChange(user, id, "Rechecked the publication against the listing.");
  assert.equal((await report()).status, "ok");
  await assert.rejects(acceptSourceChange(user, id, "Duplicate approval"), { code: "REVIEW_STALE" });
  now.setUTCDate(20);
  assert.equal((await checkPublisher(user, url, sample("2028"), now)).status, "ok");
});
