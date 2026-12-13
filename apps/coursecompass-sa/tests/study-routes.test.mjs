import test from "node:test";
import assert from "node:assert/strict";
import { catalogueFixture } from "./catalogue-fixture.mjs";
import { discoveryRow, catalogueCounts } from "../lib/catalogue/discovery.ts";
import { defaultCourseSearchParams, parseCourseSearchParams, buildCoursesUrl } from "../lib/courses/course-service.ts";
import { defaultSearchFilters, filtersFromSearchParams } from "../lib/search/search-utils.ts";
import { getSearchResults } from "../lib/search/search-service.ts";
import { reviewBatch, studyRoutes } from "../lib/catalogue/study-routes.ts";

const nursing = studyRoutes.find(row=>row.officialProgrammeCode==="10131002");
test("review rejects missing intake, unsupported claims and duplicate campus/period identities",()=>{
  const second = {...nursing,id:nursing.id+"-copy"};
  for(const patch of [{intakeYear:undefined},{intakeYear:2028},{qualificationType:""},{sources:[]},
      {officialCourseUrl:"https://example.test/"},{confidence:undefined},{requirements:{ruleId:null}},
      {sources:nursing.sources.map(s=>({...s,year:2026}))}]){
    assert.throws(()=>reviewBatch([{...nursing,...patch}]));
  }
  assert.throws(()=>reviewBatch([nursing,second]),/Duplicate offering/);
  assert.throws(()=>reviewBatch([nursing,{...second,programmeId:"another",name:"Another name"}]),/Duplicate offering/);
  assert.throws(()=>reviewBatch([nursing,{...nursing,campus:"Other campus"}]),/Duplicate offering ID/);
  assert.equal(reviewBatch(studyRoutes).length,12);
  assert.ok(studyRoutes.every(r=>r.confidence.fees==="unknown" && r.fees.scenario===null));
});

test("v44 upgrade, second import, failed evidence, withdrawal, original IDs and editorial data",async()=>{
  const {sqlite,load}=catalogueFixture();
  const server=load("lib/catalogue/server.ts");
  const original=["pilot","gauteng-engineering"].flatMap(k=>load("lib/catalogue/"+k+".json"));
  assert.equal(original.length,26);
  assert.equal(original.filter(r=>discoveryRow(r).terms.includes("nursing")).length,0);
  await server.ensurePilotCatalogue();
  const before=sqlite.prepare("select id,payload_json from content_records where id like 'cc-%' order by id").all();
  await server.ensurePilotCatalogue();
  assert.deepEqual(sqlite.prepare("select id,payload_json from content_records where id like 'cc-%' order by id").all(),before);
  const rows=await server.getPublishedOfferings();
  const oldIds=new Set(original.map(r=>r.id));
  assert.equal(rows.filter(r=>oldIds.has(r.id)).length,26);
  assert.equal(rows.filter(r=>!oldIds.has(r.id)).length,12);
  assert.equal(new Set(rows.map(r=>r.programmeId)).size,38);
  assert.equal(sqlite.prepare("select count(*) n from verification_records where record_type='programme'").get().n,38);
  assert.equal(sqlite.prepare("select count(*) n from platform_settings where key like 'catalogue:%'").get().n,3);
  sqlite.prepare("update content_records set is_active='false',status='archived' where id=?").run(nursing.id);
  assert.equal(await server.getPublishedOffering(nursing.programmeId),null);
  const removed=await load("app/api/v1/catalogue/offerings/[id]/route.ts").GET(null,{params:Promise.resolve({id:nursing.id})});
  assert.equal(removed.status,404);
  sqlite.prepare("update verification_records set status='rejected' where record_id=?").run(studyRoutes[1].id);
  assert.equal((await server.getPublishedOfferings()).length,36);
  const trade=studyRoutes.at(-1);
  sqlite.prepare("update content_records set id='retained-editorial-id' where id=?").run(trade.id);
  sqlite.prepare("update verification_records set record_id='retained-editorial-id' where record_id=?").run(trade.id);
  sqlite.prepare("update content_records set payload_json=json_set(payload_json,'$.id','retained-editorial-id') where id='retained-editorial-id'").run();
  sqlite.exec("delete from platform_settings where key='catalogue:study-routes-2027-v1'");
  await server.ensurePilotCatalogue();
  assert.equal((await server.getPublishedOfferings()).length,36);
  assert.equal((await server.getPublishedOffering(trade.programmeId)).id,"retained-editorial-id");
  assert.equal(await server.getPublishedOffering(nursing.id),null);
});
test("actual programmes API, global search and Products agree on IDs, coverage and numeric APS",async t=>{
  const {load}=catalogueFixture();
  const api=load("app/api/v1/catalogue/programmes/route.ts");
  const saved=global.fetch;
  global.fetch=async input=>api.GET(new Request(new URL(input,"https://fixture.test")));
  t.after(()=>{global.fetch=saved});
  const catalogue=async p=>(await (await fetch("/api/v1/catalogue/programmes?"+p)).json()).data;
  const ids=rows=>rows.map(r=>r.id).sort();
  const all=(await catalogue("")).offerings;
  const coverage=all.map(discoveryRow);
  const counts=catalogueCounts(coverage);
  console.log("Course coverage",JSON.stringify(counts));
  assert.deepEqual(Object.fromEntries(counts.fields),{"artisan-trades":2,"business-and-management":5,education:2,engineering:26,"health-sciences":3});
  assert.equal(counts.open,0);
  for(const [field,count] of counts.fields){
    const search=await getSearchResults({query:"",filters:{...defaultSearchFilters,field},sort:"relevance"});
    const courses=await catalogue("field="+field);
    assert.equal(search.total,count);assert.equal(courses.total,count);assert.deepEqual(ids(search.courses),ids(courses.offerings));
  }
  for(const [query,total] of [["",38],["Nursing",1],["Okiep",2],["water treatment",0],["10131002",1],["TVET",2]]){
    const search=await getSearchResults({query,filters:defaultSearchFilters,sort:"relevance"});
    const result=await catalogue("q="+encodeURIComponent(query));
    assert.equal(result.total,total,query);assert.deepEqual(ids(search.courses),ids(result.offerings));
    assert.equal(search.coverage.length,38);
  }
  assert.equal((await catalogue("intake=2028")).total,0);
  assert.equal((await catalogue("institution=spu")).total,0);
  assert.equal((await catalogue("province=Northern+Cape&campus=Namaqualand&mode=apprenticeship")).total,2);
  const p={...defaultCourseSearchParams,query:"nursing",field:"health-sciences",province:"Gauteng",campus:"Prinshof",institution:"up",intake:"2027",aps:"28"};
  const url=buildCoursesUrl(p);
  assert.deepEqual(parseCourseSearchParams(new URLSearchParams(url.split("?")[1])),p);
  assert.equal((await catalogue(url.split("?")[1])).offerings[0].id,nursing.id);
  const deep = new URLSearchParams(url.split("?")[1]);
  const globalResult=await getSearchResults({query:deep.get("q"),filters:filtersFromSearchParams(deep),sort:"relevance"});
  assert.deepEqual(ids(globalResult.courses),[nursing.id]);
  for(const query of ["institution=up&aps=30","institution=up&aps=29","qualification=artisan-trade","campus=Prinshof","intake=2028"]){
    const search=await getSearchResults({query:"",filters:filtersFromSearchParams(new URLSearchParams(query)),sort:"relevance"});
    assert.deepEqual(ids(search.courses),ids((await catalogue(query)).offerings),query);
  }
  const {publishedFilters}=load("app/courses/components/course-options.ts");
  const options=publishedFilters(coverage,p);
  const values=options.find(f=>f.key==="aps").options.slice(1).map(([v])=>Number(v));
  assert.deepEqual(values,[...values].sort((a,b)=>a-b));
  assert.equal(options.find(f=>f.key==="field").options.length,6);
  assert.ok(publishedFilters(coverage,{...p,institution:"northern-cape-rural-tvet",aps:""}).find(f=>f.key==="aps").disabled);
});
test("trade routes require provider assessment and nursing requires Life Sciences",async()=>{
  const {load}=catalogueFixture();
  const {assessOffering}=load("lib/catalogue/model.ts");
  const marks=["home-language","first-additional-language","mathematics","geography","physical-sciences","economics","life-orientation"].map((subjectId,i)=>({subjectId,mark:82,...(i<2?{subjectName:i?"Setswana First Additional Language":"English Home Language"}:{})}));
  const check=r=>assessOffering(r,marks,{qualificationSystem:"NSC",bachelorsEntry:true},new Date("2026-12-13"));
  assert.equal(check(nursing).status,"more_information_needed");
  assert.match(check(nursing).missingInformation.join(" "),/life sciences/);
  marks.push({subjectId:"life-sciences",mark:50});
  assert.equal(check(nursing).status,"minimums_appear_met");
  for(const trade of studyRoutes.filter(r=>r.studyMode==="Apprenticeship")){
    assert.equal(check(trade).score,null); assert.equal(check(trade).status,"more_information_needed");
    assert.equal(trade.application.closingDate,null);assert.equal(trade.durationYears,null);
  }
  const api=load("app/api/v1/matches/programmes/route.ts");
  for(const [route,n] of [["tvet",2],["university",36],["apprenticeship",2]]){
    const res=await api.POST(new Request("https://fixture.test/api",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({subjects:marks,preferences:{studyRoutes:[route]}})}));
    assert.equal(res.status,200);assert.equal((await res.json()).data.length,n);
  }
});

test("editorial review blocks re-keyed duplicates, mismatched cycles and unsupported confidence",async()=>{
  const {load}=catalogueFixture();
  const admin=load("lib/admin-service.ts");
  const domain=load("lib/admin-domain.ts");
  await load("lib/catalogue/server.ts").ensurePilotCatalogue();
  const user={email:"review@example.test",role:"super_admin"}, ctx={correlationId:"review-test"};
  const duplicate={...nursing,id:"test-relabelled",name:"Different label",programmeId:"test-new",academicYear:"2027"};
  const invalid=domain.validateImportRows("courses",[nursing,duplicate]);
  assert.ok(invalid[1].issues.some(i=>i.field==="programmeId"));
  await admin.createAdminResource("courses",{payload:duplicate},user,ctx);
  const approve=academicYear=>admin.verifyAdminResource("courses",duplicate.id,{academicYear,sourceUrl:nursing.officialCourseUrl,publish:true},user,ctx);
  await assert.rejects(approve("2028"),{code:"CATALOGUE_SOURCE_REQUIRED"});
  await assert.rejects(approve("2027"),{code:"DUPLICATE_OFFERING"});
  assert.throws(()=>reviewBatch([{...nursing,confidence:{...nursing.confidence,fees:"verified"}}]));
  assert.throws(()=>reviewBatch([{...nursing,application:{...nursing.application,closingDate:null}}]));
  const {offeringKeys}=load("lib/catalogue/model.ts");
  const original=new Set(offeringKeys(nursing));
  for(const patch of [{campus:"Another campus"},{intakeYear:2028}])
    assert.ok(!offeringKeys({...nursing,...patch}).some(k=>original.has(k)));
});

test("review keeps the UJ programme page and separate same-cycle prospectus valid",async()=>{
  const {load}=catalogueFixture();
  const rows=await load("lib/catalogue/server.ts").getPublishedOfferings();
  const uj=rows.find(r=>r.institutionId==="uj");
  const admin=load("lib/admin-service.ts");
  const user={email:"uj-review@example.test",role:"super_admin"};
  for(const sourceUrl of [uj.officialCourseUrl,uj.sources.find(s=>s.kind==="requirements"&&s.year===uj.intakeYear).url]){
    const result=await admin.verifyAdminResource("courses",uj.id,{sourceUrl,academicYear:String(uj.intakeYear),publish:true},user,{correlationId:"uj-test"});
    assert.equal(result.status,"verified");
  }
});
