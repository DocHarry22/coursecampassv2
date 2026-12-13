// Offline dry run. No remote database, network, admin session or schedule.
import assert from "node:assert/strict";
import { catalogueFixture } from "../tests/catalogue-fixture.mjs";
const {load,sqlite}=catalogueFixture();
const {ensurePilotCatalogue,getPublishedOfferings}=load("lib/catalogue/server.ts");
const {reviewBatch,studyRoutes,STUDY_RELEASE}=load("lib/catalogue/study-routes.ts");
const {discoveryRow,catalogueCounts}=load("lib/catalogue/discovery.ts");
const {programmes,careers}=load("lib/coursecompass.ts");
const expected=reviewBatch(studyRoutes);
const baseline=["pilot","gauteng-engineering"].flatMap(name=>load("lib/catalogue/"+name+".json"));
const originalIds=new Set(baseline.map(item=>item.id));
const snapshot=()=>sqlite.prepare("SELECT id,status,is_active,payload_json FROM content_records ORDER BY id").all();
await ensurePilotCatalogue();
const first=snapshot();
await ensurePilotCatalogue();
assert.deepEqual(snapshot(),first);
const published=await getPublishedOfferings();
const added=published.filter(row=>!originalIds.has(row.id));
assert.equal(published.length,baseline.length+expected.length);
assert.deepEqual(added.map(row=>row.id).sort(),expected.map(row=>row.id).sort());
const counts=rows=>catalogueCounts(rows.map(discoveryRow));
console.log(JSON.stringify({release:STUDY_RELEASE,scope:"in-memory release fixture",repeatedImport:"identical",before:counts(baseline),
  after:counts(published),excludedExamples:{programmes:programmes.length,careers:careers.length},added},null,2));
sqlite.close();
