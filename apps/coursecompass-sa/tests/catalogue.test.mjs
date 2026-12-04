import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogueFixture } from './catalogue-fixture.mjs';
const profile=(math=80)=>[
 {subjectId:'home-language',mark:80,subjectName:'English Home Language'},
 {subjectId:'first-additional-language',mark:80,subjectName:'Setswana First Additional Language'},
 {subjectId:'mathematics',mark:math},{subjectId:'physical-sciences',mark:80},
 {subjectId:'geography',mark:80},{subjectId:'life-sciences',mark:80},{subjectId:'life-orientation',mark:100}
];
test('release persists exactly six distinct offerings and one unpublished review candidate',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');
 const first=await server.getPublishedOfferings();const second=await server.getPublishedOfferings();
 assert.equal(first.length,6);assert.deepEqual(first,second);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM content_records').get().n,7);
 assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action='catalogue.bootstrap'").get().n,1);
 assert.ok(first.every(x=>x.application.status==='closed'&&x.officialProgrammeCode===null));
 assert.ok(first.every(x=>x.fees.year===2026&&x.fees.scenario.year===2027&&x.sources.some(s=>s.kind==='fees')));
});
test('restart/read never overwrites edits, resurrects archived records or publishes a draft',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');const [row]=await server.getPublishedOfferings();
 row.name='Reviewed programme title';row.requirements.subjects[0].minimumPercentage=75;
 sqlite.prepare('UPDATE content_records SET payload_json=? WHERE id=?').run(JSON.stringify(row),row.id);
 assert.equal((await server.getPublishedOfferings()).find(x=>x.id===row.id).name,row.name);
 sqlite.prepare("UPDATE content_records SET status='archived' WHERE id=?").run(row.id);
 assert.equal((await server.getPublishedOfferings()).length,5);
 assert.equal(sqlite.prepare("SELECT status FROM content_records WHERE id=?").get(row.id).status,'archived');
});
test('evidence rejection and invalid published payloads fail closed',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');const [row]=await server.getPublishedOfferings();
 sqlite.prepare("UPDATE verification_records SET status='rejected' WHERE record_id=?").run(row.id);
 assert.equal((await server.getPublishedOfferings()).length,5);
 const other=(await server.getPublishedOfferings())[0];
 sqlite.prepare("UPDATE content_records SET payload_json=json_set(payload_json,'$.fees.scenario.minCents',999999999) WHERE id=?").run(other.id);
 await assert.rejects(()=>server.getPublishedOfferings(),/needs review/);
});
test('academic checks require APS, subject marks, actual language and certificate context',async()=>{
 const {load}=catalogueFixture();const [o]=await load('lib/catalogue/server.ts').getPublishedOfferings();const {assessOffering}=load('lib/catalogue/model.ts');const now=new Date('2026-12-04');
 assert.equal(assessOffering(o,profile(),{qualificationSystem:'NSC',bachelorsEntry:true},now).status,'minimums_appear_met');
 const gap=assessOffering(o,profile(69),{qualificationSystem:'NSC',bachelorsEntry:true},now);assert.equal(gap.status,'minimums_not_met');assert.match(gap.requirementsNotMet.join(' '),/70%/);
 assert.equal(assessOffering(o,profile(70),{qualificationSystem:'IEB',bachelorsEntry:true},now).status,'minimums_appear_met');
 assert.equal(assessOffering(o,profile(),{},now).status,'more_information_needed');
 assert.equal(assessOffering(o,profile(),{qualificationSystem:'other',bachelorsEntry:true},now).status,'more_information_needed');
 const foreign = assessOffering(o,profile(20),{qualificationSystem:'other',bachelorsEntry:true},now); assert.equal(foreign.status,'more_information_needed'); assert.equal(foreign.score,null); assert.deepEqual(foreign.requirementsNotMet,[]);
 const noNames=profile().map(({subjectName,...s})=>s);assert.equal(assessOffering(o,noNames,{qualificationSystem:'NSC',bachelorsEntry:true},now).status,'more_information_needed');
 assert.equal(assessOffering(o,profile(),{qualificationSystem:'NSC',bachelorsEntry:true},new Date('2027-05-01')).status,'more_information_needed');
 assert.equal(assessOffering(o,profile(),{qualificationSystem:'NSC',bachelorsEntry:true},now).admissionGuaranteed,false);
});
test('alias lookup resolves programme IDs to offering IDs without invented duplicates',async()=>{
 const {load}=catalogueFixture();const server=load('lib/catalogue/server.ts');const [o]=await server.getPublishedOfferings();
 assert.equal((await server.getPublishedOffering(o.programmeId)).id,o.id);
 assert.equal(await server.getPublishedOffering('cc-nwu-electromechanical-review'),null);
});

test('publication reads beyond 500 rows without losing records',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');const [base]=await server.getPublishedOfferings();
 const add=sqlite.prepare("INSERT INTO content_records(id,record_type,slug,title,payload_json,status,is_active,created_by_email,updated_by_email,created_at,updated_at) VALUES(?,'programme',?,?,?,'verified','true','test','test','2026-12-04','2026-12-04')");
 const verify=sqlite.prepare("INSERT INTO verification_records(id,record_type,record_id,status,source_title,source_url,source_organisation,academic_year,created_at,updated_at) VALUES(?,'programme',?,'verified','test','https://example.test','test','2027','2026-12-04','2026-12-04')");
 sqlite.exec('BEGIN');
 for(let i=0;i<501;i++){const row={...base,id:`fixture-offering-${i}`,programmeId:`fixture-programme-${i}`};add.run(row.id,row.id,row.name,JSON.stringify(row));verify.run(`e-${row.id}`,row.id);}
 sqlite.exec('COMMIT');assert.equal((await server.getPublishedOfferings()).length,507);
});


test('published offering favourites and tracker writes preserve ownership and institution checks',async()=>{
 const fixture=catalogueFixture();const {sqlite,load,setUser}=fixture;
 const [offering]=await load('lib/catalogue/server.ts').getPublishedOfferings();
 const favourites=load('app/api/v1/me/favourites/route.ts');const applications=load('app/api/v1/me/applications/route.ts');
 const request=(body)=>new Request('https://example.test/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await favourites.POST(request({itemType:'programme',itemId:offering.id}))).status,401);
 for (const email of ['learner-a@example.test','learner-b@example.test']) sqlite.prepare("INSERT OR IGNORE INTO user_accounts(id,email,display_name,role,status,created_at,updated_at,last_login_at) VALUES(?,?,?,'learner','active','2026-12-04','2026-12-04','2026-12-04')").run(email,email,'Test learner');
 setUser({email:'learner-a@example.test',role:'learner'});
 const saved=await favourites.POST(request({itemType:'programme',itemId:offering.programmeId}));assert.equal(saved.status,201);const savedBody=await saved.json();assert.equal(savedBody.data.itemId,offering.id);
 const tracked=await applications.POST(request({programmeId:offering.programmeId,institutionId:'nwu'}));assert.equal(tracked.status,201);const trackedBody=await tracked.json();assert.equal(trackedBody.data.programmeId,offering.id);
 assert.equal((await applications.POST(request({programmeId:offering.id,institutionId:'uct'}))).status,422);
 setUser({email:'learner-b@example.test',role:'learner'});
 assert.equal((await favourites.DELETE(request({id:savedBody.data.id}))).status,404);
 assert.equal((await applications.PATCH(request({id:trackedBody.data.id,status:'submitted'}))).status,404);
 assert.equal(sqlite.prepare('SELECT status FROM application_records WHERE id=?').get(trackedBody.data.id).status,'considering');
 setUser({email:'learner-a@example.test',role:'learner'});
 assert.equal((await favourites.DELETE(request({id:savedBody.data.id}))).status,200);
});
