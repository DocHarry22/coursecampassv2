import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogueFixture } from './catalogue-fixture.mjs';
const profile=(math=80)=>[
 {subjectId:'home-language',mark:80,subjectName:'English Home Language'},
 {subjectId:'first-additional-language',mark:80,subjectName:'Setswana First Additional Language'},
 {subjectId:'mathematics',mark:math},{subjectId:'physical-sciences',mark:80},
 {subjectId:'geography',mark:80},{subjectId:'life-sciences',mark:80},{subjectId:'life-orientation',mark:100}
];
test('release persists 38 distinct offerings across five institutions and one unpublished candidate',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');
 const first=await server.getPublishedOfferings();const second=await server.getPublishedOfferings();
 assert.equal(first.length,38);assert.deepEqual(first,second);
 assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM content_records').get().n,39);
 assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action='catalogue.bootstrap'").get().n,3);
 assert.deepEqual(Object.fromEntries(['nwu','up','uj','wits'].map(id=>[id,first.filter(row=>row.institutionId===id).length])),{nwu:6,up:19,uj:3,wits:8});
 assert.ok(first.every(x=>x.application.status==='closed'));
 assert.ok(first.filter(x=>x.institutionId==='uj').every(x=>x.officialProgrammeCode));
 assert.ok(first.every(x=>x.sources.some(s=>s.kind==='fees') || (x.confidence?.fees==='unknown' && x.fees.scenario===null && x.fees.publishedEstimateCents===null)));
 assert.equal(first.filter(x=>x.studyField==='engineering').length,26);
 assert.equal(first.filter(x=>x.institutionId==='northern-cape-rural-tvet').length,2);
 assert.ok(first.filter(x=>x.studyField==='engineering'&&x.institutionId!=='up').every(x=>x.fees.year===2026&&x.fees.scenario.year===2027));
});
test('restart/read never overwrites edits, resurrects archived records or publishes a draft',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');const [row]=await server.getPublishedOfferings();
 row.name='Reviewed programme title';row.requirements.subjects[0].minimumPercentage=75;
 sqlite.prepare('UPDATE content_records SET payload_json=? WHERE id=?').run(JSON.stringify(row),row.id);
 assert.equal((await server.getPublishedOfferings()).find(x=>x.id===row.id).name,row.name);
 sqlite.prepare("UPDATE content_records SET status='archived' WHERE id=?").run(row.id);
 assert.equal((await server.getPublishedOfferings()).length,37);
 assert.equal(sqlite.prepare("SELECT status FROM content_records WHERE id=?").get(row.id).status,'archived');
});
test('evidence rejection and invalid published payloads fail closed',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');const [row]=await server.getPublishedOfferings();
 sqlite.prepare("UPDATE verification_records SET status='rejected' WHERE record_id=?").run(row.id);
 assert.equal((await server.getPublishedOfferings()).length,37);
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
 sqlite.exec('COMMIT');assert.equal((await server.getPublishedOfferings()).length,539);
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


test('an existing NWU release gains other universities without reseeding edited NWU rows',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');
 const first=await server.getPublishedOfferings();const nwu=first.find(x=>x.institutionId==='nwu');
 nwu.name='Editorial NWU title';sqlite.prepare("UPDATE content_records SET payload_json=?,is_active='false' WHERE id=?").run(JSON.stringify(nwu),nwu.id);
 sqlite.exec("DELETE FROM verification_records WHERE record_id NOT LIKE 'cc-nwu-%'; DELETE FROM content_records WHERE json_extract(payload_json,'$.seedRelease') IN ('gauteng-engineering-2027-v1','study-routes-2027-v1'); DELETE FROM platform_settings WHERE key IN ('catalogue:gauteng-engineering-2027-v1','catalogue:study-routes-2027-v1'); DELETE FROM audit_logs WHERE id IN ('catalogue:gauteng-engineering-2027-v1','catalogue:study-routes-2027-v1')");
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM content_records').get().n,7);
 const after=await server.getPublishedOfferings();assert.equal(after.length,37);assert.equal(after.filter(x=>x.institutionId!=='nwu').length,32);
 const preserved=sqlite.prepare('SELECT title,payload_json,is_active FROM content_records WHERE id=?').get(nwu.id);
 assert.equal(JSON.parse(preserved.payload_json).name,'Editorial NWU title');assert.equal(preserved.is_active,'false');
 const evidence=sqlite.prepare("SELECT source_organisation AS organisation,count(*) AS n FROM verification_records GROUP BY source_organisation").all();
 assert.deepEqual(evidence.map(x=>[x.organisation,x.n]),[['North-West University',6],['Northern Cape Rural TVET College',2],['University of Johannesburg',3],['University of Pretoria',19],['University of the Witwatersrand',8]]);
});

test('UP, UJ and Wits apply their own scores, language and subject gates',async()=>{
 const {load}=catalogueFixture();const rows=await load('lib/catalogue/server.ts').getPublishedOfferings();const {assessOffering}=load('lib/catalogue/model.ts');const context={qualificationSystem:'NSC',bachelorsEntry:true};const now=new Date('2026-12-04');
 const row=id=>rows.find(x=>x.institutionId===id && x.studyField==='engineering');
 const all70=profile().map(x=>({...x,mark:70}));
 assert.equal(assessOffering(row('up'),all70,context,now).score,36);
 assert.equal(assessOffering(row('uj'),all70,context,now).score,36);
 assert.equal(assessOffering(row('wits'),all70,context,now).score,42);
 assert.equal(assessOffering(row('wits'),all70,context,now).status,'minimums_appear_met');
 const lowerLO=all70.map(x=>x.subjectId==='life-orientation'?{...x,mark:60}:x);
 assert.equal(assessOffering(row('wits'),lowerLO,context,now).status,'minimums_not_met');
 const sixtyMath=all70.map(x=>x.subjectId==='mathematics'?{...x,mark:60}:x);
 assert.equal(assessOffering(row('uj'),sixtyMath,context,now).status,'minimums_appear_met');
 assert.equal(assessOffering(row('up'),sixtyMath,context,now).status,'minimums_not_met');
 const technical=all70.map(x=>x.subjectId==='mathematics'?{...x,subjectId:'technical-mathematics'}:x);
 assert.equal(assessOffering(row('uj'),technical,context,now).status,'minimums_appear_met');
 assert.notEqual(assessOffering(row('up'),technical,context,now).status,'minimums_appear_met');
 const afrikaans=all70.map(x=>x.subjectId==='home-language'?{...x,subjectName:'Afrikaans Home Language'}:x);
 assert.equal(assessOffering(row('nwu'),afrikaans,context,now).status,'minimums_appear_met');
 assert.equal(assessOffering(row('uj'),afrikaans,context,now).status,'minimums_not_met');
 assert.ok(assessOffering(row('wits'),all70,context,now).warnings.some(x=>/wait-listed/.test(x)));
});

test('extra high subjects cannot replace required English, maths or science in programme scores',async()=>{
 const {load}=catalogueFixture();const rows=await load('lib/catalogue/server.ts').getPublishedOfferings();const {assessOffering}=load('lib/catalogue/model.ts');
 const marks=[{subjectId:'home-language',subjectName:'English Home Language',mark:60},{subjectId:'first-additional-language',subjectName:'Setswana First Additional Language',mark:90},{subjectId:'mathematics',mark:80},{subjectId:'physical-sciences',mark:60},{subjectId:'geography',mark:90},{subjectId:'life-sciences',mark:90},{subjectId:'economics',mark:90},{subjectId:'life-orientation',mark:90}];
 const run=id=>assessOffering(rows.find(x=>x.institutionId===id),marks,{qualificationSystem:'NSC',bachelorsEntry:true},new Date('2026-12-04'));
 assert.equal(run('wits').score,49);assert.equal(run('uj').score,38);
});

test('unknown fees remain unknown and published ranges stay separate from uplift scenarios',async()=>{
 const {load}=catalogueFixture();const rows=await load('lib/catalogue/server.ts').getPublishedOfferings();const model=load('lib/catalogue/model.ts');const client=load('lib/catalogue/client.ts');
 const up=rows.find(x=>x.institutionId==='up');assert.equal(client.toCourse(up).annualFees,null);assert.match(model.feeLabel(up),/unverified/);assert.equal(up.fees.publishedEstimateCents,null);
 const uj=rows.find(x=>x.institutionId==='uj');assert.equal(uj.fees.publishedRange.minCents,3404000);assert.equal(uj.fees.scenario.maxCents,4769600);assert.match(model.feeBaselineLabel(uj),/2026 published range/);
 const wits=rows.find(x=>x.institutionId==='wits');assert.equal(wits.fees.publishedEstimateCents,7160000);assert.equal(wits.fees.scenario.minCents,7518000);
 const invalid={...uj,fees:{...uj.fees,publishedRange:{minCents:100,maxCents:1}}};assert.equal(model.offeringSchema.safeParse(invalid).success,false);
 assert.equal(model.offeringSchema.safeParse({...uj,requirements:{...uj.requirements,ruleId:'wits-aps-2027'}}).success,false);
 assert.equal(model.offeringSchema.safeParse({...uj,sources:uj.sources.filter(source=>source.kind!=='requirements')}).success,false);
});


test('protected editing retains catalogue descriptions, nested fee data and review gates',async()=>{
 const {sqlite,load}=catalogueFixture();const server=load('lib/catalogue/server.ts');const rows=await server.getPublishedOfferings();const base=rows.find(x=>x.institutionId==='up');
 const admin=load('lib/admin-service.ts');const user={email:'reviewer@example.test',role:'super_admin'};const context={ipAddress:null,userAgent:'catalogue-fixture',correlationId:'fixture'};
 const id='fixture-reviewed-up-offering';
 const created=await admin.createAdminResource('courses',{payload:{...base,id,programmeId:'fixture-reviewed-up-programme',officialProgrammeCode:'TEST-UNIQUE',name:'Fixture reviewed UP option',academicYear:'2027',description:'Original reviewed description'}},user,context);
 assert.equal(created.payload.description,'Original reviewed description');assert.equal(created.payload.fees.scenario,null);assert.equal(created.status,'pending_verification');
 assert.equal((await server.getPublishedOfferings()).length,38);
 await admin.verifyAdminResource('courses',id,{sourceUrl:base.officialCourseUrl,sourceTitle:'Fixture reviewed evidence',sourceOrganisation:base.institutionName,academicYear:'2027',publish:true},user,context);
 assert.equal((await server.getPublishedOfferings()).length,39);
 const edited=await admin.updateAdminResource('courses',id,{payload:{id:'attempted-id-change',description:'Updated reviewed description'}},user,context);
 assert.equal(edited.payload.id,id);assert.equal(edited.payload.description,'Updated reviewed description');assert.equal(edited.payload.fees.scenario,null);
 assert.equal((await server.getPublishedOfferings()).length,38);
 assert.equal(sqlite.prepare('SELECT status FROM verification_records WHERE record_id=?').get(id).status,'pending_verification');
});
