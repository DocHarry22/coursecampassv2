import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogueFixture } from './catalogue-fixture.mjs';
const body=(value,headers={})=>new Request('https://coursecompass.test/api',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(value)});
const data=async response=>(await response.json()).data;
const completeProfile={givenNames:'Synthetic Learner',surname:'Test',dateOfBirth:'1998-04-12',ageGroup:'adult',citizenship:'South African',identityType:'passport',identityNumber:'TEST-PASSPORT-0001',contactEmail:'learner@example.test',mobile:'+27820000000',addressLine:'Test address',city:'Test town',country:'South Africa',qualificationSystem:'NSC',schoolYear:'2016',currentStage:'completed_school',previousStudy:'none',consentToStore:true};
function user(f,email='learner-a@example.test') { f.sqlite.prepare("INSERT OR IGNORE INTO user_accounts(id,email,display_name,role,status,created_at,updated_at,last_login_at) VALUES(?,?,?,'learner','active','2026-12-04','2026-12-04','2026-12-04')").run(email,email,'Synthetic Learner'); f.setUser({id:email,email,role:'learner',status:'active'}); }
function fixture() { const f=catalogueFixture();f.setSetting('COURSECOMPASS_PROFILE_KEY',Buffer.alloc(32,7).toString('base64'));return f; }
async function save(f,profile=completeProfile,complete=true){return f.load('app/api/v1/me/application-profile/route.ts').PUT(body({profile,complete}));}

test('private profiles enforce authentication, consent, encryption, owner isolation and deletion',async()=>{
 const f=fixture(),route=f.load('app/api/v1/me/application-profile/route.ts');
 assert.equal((await route.GET()).status,401);assert.equal((await save(f)).status,401);
 user(f);assert.equal((await save(f)).status,200);
 const row=f.sqlite.prepare('SELECT * FROM learner_application_profiles').get();assert.ok(row.completed_at);assert.doesNotMatch(row.encrypted_payload,/Synthetic|TEST-PASSPORT|learner@example/);
 assert.equal((await data(await route.GET())).profile.identityNumber,'TEST-PASSPORT-0001');
 await assert.rejects(()=>f.load('lib/applications/profile-store.ts').unsealProfile(row.encrypted_payload,'different-owner'));
 user(f,'learner-b@example.test');assert.equal(await data(await route.GET()),null);assert.equal((await route.DELETE(body({confirm:'DELETE PROFILE'}))).status,200);
 user(f);assert.equal((await data(await route.GET())).profile.surname,'Test');assert.equal((await route.DELETE(body({confirm:'DELETE PROFILE'}))).status,200);assert.equal(await data(await route.GET()),null);
});
test('draft profiles cannot pass onboarding; invalid dates, missing permission and unconfigured encryption fail safely',async()=>{
 const f=fixture();user(f);assert.equal((await save(f,{ageGroup:'adult',consentToStore:true},false)).status,200);
 assert.equal((await data(await f.load('app/api/v1/me/application-profile/route.ts').GET())).completedAt,null);
 const guided=f.load('app/api/v1/me/guided-applications/route.ts');assert.equal((await guided.POST(body({type:'institution',id:'wits',action:'open',acknowledged:true}))).status,409);
 assert.equal((await save(f,{...completeProfile,dateOfBirth:'2026-02-30'})).status,422);
 assert.equal((await save(f,{...completeProfile,consentToStore:false})).status,422);
 assert.equal((await save(f,{...completeProfile,dateOfBirth:'2010-04-12',ageGroup:'under18'},false)).status,422);
 assert.equal((await save(f,{...completeProfile,dateOfBirth:'2010-04-12',ageGroup:'under18',guardianName:'Synthetic Guardian',guardianRelationship:'Parent',guardianContact:'guardian@example.test',guardianConsent:true})).status,200);
 f.setSetting('COURSECOMPASS_PROFILE_KEY','');assert.equal((await save(f)).status,503);
});
test('guided redirects resolve only server-selected sources and preserve submission reports across repeat opens',async()=>{
 const f=fixture(),route=f.load('app/api/v1/me/guided-applications/route.ts');assert.equal((await route.GET()).status,401);user(f);await save(f);
 const selection={type:'funding',id:'cc-funding-nsfas-bursary',action:'prepare'};
 let result=await route.POST(body(selection));assert.equal(result.status,200);const first=await data(result);assert.equal(first.record.state,'preparing');assert.equal(first.submittedToProvider,false);
 result=await route.POST(body({...selection,action:'open',acknowledged:false}));assert.equal(result.status,422);
 result=await route.POST(body({...selection,action:'open',acknowledged:true,url:'https://attacker.example/steal',state:'accepted'}));assert.equal(result.status,200);const opened=await data(result);assert.equal(opened.url,'https://my.nsfas.org.za/');assert.equal(opened.profileTransferred,false);assert.equal(opened.record.state,'portal_opened');assert.equal(opened.record.reportedSubmittedAt,null);
 result=await route.POST(body({...selection,action:'update',state:'reported_submitted',reference:'TEST-REF-01',checklist:['Not a real checklist field']}));assert.equal(result.status,200);const reported=await data(result);assert.ok(reported.record.reportedSubmittedAt);assert.deepEqual(reported.record.checklist,[]);
 result=await route.POST(body({...selection,action:'open',acknowledged:true}));assert.equal((await data(result)).record.state,'reported_submitted');assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM guided_application_records').get().n,1);
 user(f,'learner-b@example.test');await save(f);assert.deepEqual(await data(await route.GET()),[]);assert.equal((await route.DELETE(body({id:first.record.id}))).status,404);
 user(f);assert.equal((await data(await route.GET()))[0].reference,'TEST-REF-01');
 assert.equal((await route.POST(body({...selection,windowId:'wrong-window'}))).status,404);assert.equal((await route.POST(body({...selection,id:'cc-funding-nwu-merit-first'}))).status,404);
});
test('all published course and funding routes have a guided destination without promoting staged funding or guessed dates',async()=>{
 const f=fixture(),targets=f.load('lib/applications/targets.ts');
 const courses=await f.load('lib/catalogue/server.ts').getPublishedOfferings();assert.ok(courses.length>=20);
 for(const c of courses){const t=await targets.resolveGuidedTarget({type:'course',id:c.id,windowId:''});assert.ok(t.url?.startsWith('https://'));assert.equal(t.status,c.application.status);assert.equal(t.cycle,String(c.intakeYear));}
 const funds=await f.load('lib/funding/server.ts').getFundingRecords();assert.equal(funds.length,20);
 for(const fnd of funds)for(const w of fnd.windows){const t=await targets.resolveGuidedTarget({type:'funding',id:fnd.id,windowId:w.id});assert.equal(t.url,['cc-funding-wits-wraf','cc-funding-wits-transitional'].includes(fnd.id)?'https://self-service.wits.ac.za/':fnd.applicationUrl);assert.equal(t.selection.windowId,w.id);assert.ok(t.steps.length);}
 const pending=await targets.resolveGuidedTarget({type:'institution',id:'provider-to-confirm',windowId:''});assert.equal(pending.url,null);assert.equal(pending.destinationKind,'unavailable');
 for(const id of ['uct','up','uj','nwu','sun','wits','unisa','cput','ukzn','tut','ufs','spu','northern-cape-urban-tvet','northern-cape-rural-tvet'])assert.ok((await targets.resolveGuidedTarget({type:'institution',id,windowId:''})).url);
});
test('return paths, official destinations and profile writers reject unsafe inputs',async()=>{
 const f=fixture(),m=f.load('lib/applications/model.ts');
 for(const value of ['https://evil.example','//evil.example','/\\evil.example','/callback','/application-profile?returnTo=/dashboard'])assert.equal(m.safeReturnPath(value),'/dashboard');
 assert.equal(m.safeReturnPath('/apply?type=course&id=cc-example'),'/apply?type=course&id=cc-example');
 for(const value of ['javascript:alert(1)','http://official.example/','https://user:pass@official.example/','https://localhost/','https://127.0.0.1/','https://example.invalid/'])assert.equal(m.officialHttps(value),null);
 user(f);const r=await f.load('app/api/v1/me/application-profile/route.ts').PUT(body({profile:completeProfile,complete:true},{origin:'https://evil.example'}));assert.equal(r.status,403);assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM learner_application_profiles').get().n,0);
});
