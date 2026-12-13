import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogueFixture } from './catalogue-fixture.mjs';
const at=new Date('2026-12-04T08:00:00+02:00');
const request=body=>new Request('https://example.test/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
function user(f,email='learner-a@example.test',role='learner'){f.sqlite.prepare("INSERT OR IGNORE INTO user_accounts(id,email,display_name,role,status,created_at,updated_at,last_login_at) VALUES(?,?,?,'learner','active','2026-12-04','2026-12-04','2026-12-04')").run(email,email,'Learner');f.setUser({email,role,institutionId:null});}
test('funding release persists 20 public listings, 30 staged routes, evidence and source register without overwriting edits',async()=>{
 const f=catalogueFixture(),s=f.load('lib/funding/server.ts');const rows=await s.getFundingRecords(f.db,at);assert.equal(rows.length,20);assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM content_records").get().n,50);assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM approval_requests WHERE queue_type='funding_review'").get().n,30);assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM funding_source_checks').get().n,59);
 const row=rows[0];row.name='Reviewed funding title';f.sqlite.prepare('UPDATE content_records SET payload_json=? WHERE id=?').run(JSON.stringify(row),row.id);assert.equal((await s.getFundingRecords(f.db,at)).find(r=>r.id===row.id).name,row.name);f.sqlite.prepare("UPDATE content_records SET status='archived' WHERE id=?").run(row.id);assert.equal((await s.getFundingRecords(f.db,at)).length,19);assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM audit_logs WHERE action='funding.bootstrap'").get().n,1);
});
test('funding windows use SAST and separate new/returning groups, unknown dates and source freshness',async()=>{
 const f=catalogueFixture(),rows=await f.load('lib/funding/server.ts').getFundingRecords(f.db,at),m=f.load('lib/funding/model.ts');const funza=rows.find(x=>x.id.endsWith('-funza')),wits=rows.find(x=>x.id.endsWith('-wits-wraf'));
 assert.equal(m.windowStatus(funza,funza.windows[0],at),'open');assert.equal(m.windowStatus(funza,funza.windows[1],at),'closed');assert.equal(m.windowStatus(wits,wits.windows[0],new Date('2026-12-06T21:59:59Z')),'upcoming');assert.equal(m.windowStatus(wits,wits.windows[0],new Date('2026-12-06T22:00:00Z')),'open');assert.equal(m.windowStatus(wits,wits.windows[0],new Date('2027-01-15T22:00:00Z')),'closed');assert.equal(m.windowStatus(funza,funza.windows[0],new Date('2027-01-20')),'review_due');assert.equal(m.windowStatus(wits,wits.windows[0],at,true),'review_due');assert.equal(m.windowStatus(wits,{...wits.windows[0],opensOn:null,observedOpenOn:null},at),'date_unconfirmed');
});
test('unknown course approval does not become a match and renewal/field restrictions explain known gaps',async()=>{
 const f=catalogueFixture(),rows=await f.load('lib/funding/server.ts').getFundingRecords(f.db,at),{assessFunding}=f.load('lib/funding/model.ts');assert.equal(assessFunding(rows.find(x=>x.id.endsWith('-mqa-renewal')),{existingMqa:false}).status,'known_gaps');const loan=assessFunding(rows.find(x=>x.id.endsWith('-absa-study')),{fieldId:'engineering',institutionId:'nwu'});assert.equal(loan.status,'information_missing');assert.deepEqual(loan.gaps,[]);assert.equal(loan.guaranteed,false);assert.equal(assessFunding(rows.find(x=>x.id.endsWith('-funza')),{fieldId:'engineering'}).status,'known_gaps');assert.equal(assessFunding(rows.find(x=>x.id.endsWith('-dsac')),{income:400000,age:41,average:64}).gaps.length,3);
});
test('funding filters keep unknown institution approval opt-in and loan coverage distinctions',async()=>{
 const f=catalogueFixture(),rows=await f.load('lib/funding/server.ts').getFundingRecords(f.db,at),{filterFunding}=f.load('lib/funding/model.ts');assert.ok(filterFunding(rows,new URLSearchParams('institution=wits')).every(x=>x.institutionIds.includes('wits')));assert.ok(filterFunding(rows,new URLSearchParams('institution=wits&includeUnknown=true')).length>2);assert.equal(filterFunding(rows,new URLSearchParams('type=student_loan&coverage=transport')).length,0);assert.equal(filterFunding(rows,new URLSearchParams('status=upcoming')).length,2);
});
test('shared overall caps, component subcaps and pending/loan amounts cannot inflate confirmed funding',()=>{
 const {calculateFundingGap}=catalogueFixture().load('lib/funding/model.ts');const costs={tuition:8000000,accommodation:8000000};const entries=[{component:'accommodation',amountCents:7000000,state:'confirmed',sharedCapId:'dsac'},{component:'accommodation',amountCents:3000000,state:'confirmed',sharedCapId:'dsac'},{component:'tuition',amountCents:8000000,state:'confirmed',sharedCapId:'dsac'},{component:'tuition',amountCents:8000000,state:'pending'},{component:'tuition',amountCents:8000000,state:'loan'}];const result=calculateFundingGap(costs,entries,{dsac:11000000,'dsac:accommodation':5000000});assert.equal(result.confirmedCents,11000000);assert.equal(result.remaining.accommodation,3000000);assert.equal(result.shortfallCents,5000000);
});
test('funding applications persist independent windows and enforce ownership on read/update/delete',async()=>{
 const f=catalogueFixture(),s=f.load('lib/funding/server.ts');const row=(await s.getFundingRecords(f.db,at)).find(x=>x.id.endsWith('-funza'));const route=f.load('app/api/v1/me/funding-applications/route.ts');assert.equal((await route.POST(request({fundingId:row.id,windowId:row.windows[0].id}))).status,401);user(f);const saved=await route.POST(request({fundingId:row.id,windowId:row.windows[0].id}));assert.equal(saved.status,201);const{id}= (await saved.json()).data;assert.equal((await route.POST(request({fundingId:row.id,windowId:row.windows[1].id}))).status,201);assert.equal((await route.POST(request({fundingId:row.id,windowId:row.windows[0].id}))).status,409);
 const patch={id,status:'submitted',reference:'REF123',notes:'Application submitted on official portal',checklist:[{label:'Receipt saved',done:true}],sponsorStatus:'submitted',residenceStatus:'funding_pending',awardCents:null};user(f,'learner-b@example.test');assert.equal((await route.PATCH(request(patch))).status,404);assert.equal((await route.DELETE(request({id}))).status,404);assert.equal((await(await route.GET()).json()).data.length,0);user(f);assert.equal((await route.PATCH(request(patch))).status,200);assert.equal(f.sqlite.prepare('SELECT sponsor_status FROM funding_applications WHERE id=?').get(id).sponsor_status,'submitted');assert.equal((await route.DELETE(request({id}))).status,200);
});
test('subscriptions canonicalise filters and in-app notifications deduplicate per user and window',async()=>{
 const f=catalogueFixture();await f.load('lib/funding/server.ts').ensureFundingRelease();user(f);const watch=f.load('app/api/v1/me/funding-watches/route.ts');assert.equal((await watch.POST(request({filters:{type:'bursary',q:'MQA'}}))).status,201);assert.equal((await watch.POST(request({filters:{q:'MQA',type:'bursary'}}))).status,409);const monitor=f.load('lib/funding/monitor.ts');assert.equal(await monitor.createFundingNotifications(f.db,at),1);assert.equal(await monitor.createFundingNotifications(f.db,at),0);const notifications=f.load('app/api/v1/me/funding-notifications/route.ts');const items=(await(await notifications.GET()).json()).data;assert.equal(items.length,1);user(f,'learner-b@example.test');assert.equal((await notifications.PATCH(request({id:items[0].id}))).status,404);assert.equal((await(await notifications.GET()).json()).data.length,0);
});
test('monitor preserves query identities, stages discoveries and changed evidence without publishing',async()=>{
 const f=catalogueFixture();await f.load('lib/funding/server.ts').ensureFundingRelease();const m=f.load('lib/funding/monitor.ts');const html='<main><h1>2027 Bursary applications</h1><p>'+('Official eligibility details and application process. '.repeat(8))+'</p><a href="/funding/new?listingid=123&amp;method=view">New bursary application</a></main>';assert.equal(m.discoverFundingLinks(html,'https://mqa.org.za/')[0].url,'https://mqa.org.za/funding/new?listingid=123&method=view');const mock=async()=>new Response(html,{headers:{'Content-Type':'text/html'}});
 f.sqlite.prepare("UPDATE funding_source_checks SET next_check_at='2099-01-01'").run();f.sqlite.prepare("UPDATE funding_source_checks SET next_check_at='2026-01-01' WHERE source_id='mqa-renew'").run();let run=await m.runFundingMonitor(f.db,mock,at);assert.equal(run.checked,1);assert.equal(f.sqlite.prepare("SELECT status FROM funding_source_checks WHERE source_id='mqa-renew'").get().status,'checked');assert.equal(f.sqlite.prepare('SELECT COUNT(*) AS n FROM funding_discoveries').get().n,1);
 run=await m.runFundingMonitor(f.db,async()=>new Response(html.replace('2027','Updated 2027'),{headers:{'Content-Type':'text/html'}}),new Date('2026-12-05T08:00:00+02:00'));assert.equal(run.checked,1);assert.equal(f.sqlite.prepare("SELECT status FROM funding_source_checks WHERE source_id='mqa-renew'").get().status,'changed');assert.equal((await f.load('lib/funding/server.ts').getFundingRecords(f.db,at)).find(x=>x.id.endsWith('-mqa-renewal')).windowStates[0].status,'review_due');assert.equal(f.sqlite.prepare("SELECT COUNT(*) AS n FROM content_records WHERE status='verified'").get().n,20);
});
test('admin/MCP reject learners, validate staged payloads and expose no public writer',async()=>{
 const f=catalogueFixture(),route=f.load('app/api/admin/funding/route.ts');assert.equal((await route.GET()).status,401);user(f);assert.equal((await route.GET()).status,403);const mcp=f.load('app/mcp/route.ts');const denied=await(await mcp.POST(request({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'funding_monitor_run',arguments:{}}}))).json();assert.equal(denied.result.isError,true);user(f,'owner@example.test','admin');assert.equal((await route.GET()).status,200);const row=f.sqlite.prepare("SELECT payload_json FROM content_records WHERE id='cc-funding-nwu-merit-first'").get();const payload=JSON.parse(row.payload_json);assert.equal((await route.POST(request({action:'publish',payload,reason:'Reviewed current policy source and fields.'}))).status,422);assert.equal(f.sqlite.prepare("SELECT status FROM content_records WHERE id=?").get(payload.id).status,'pending_verification');
});
test('published funding pagination exceeds 500 and invalid verified data fails closed',async()=>{
 const f=catalogueFixture(),s=f.load('lib/funding/server.ts');const [base]=await s.getFundingRecords(f.db,at);const insert=f.sqlite.prepare("INSERT INTO content_records(id,record_type,slug,title,payload_json,status,is_active,created_by_email,updated_by_email,created_at,updated_at) VALUES(?,'bursary',?,?,?,'verified','true','test','test','2026-12-04','2026-12-04')");const evidence=f.sqlite.prepare("INSERT INTO verification_records(id,record_type,record_id,status,source_title,source_url,source_organisation,academic_year,created_at,updated_at) VALUES(?,'bursary',?,'verified','test','https://example.test','test','2027','2026-12-04','2026-12-04')");f.sqlite.exec('BEGIN');for(let i=0;i<501;i++){const row={...base,id:`cc-funding-fixture-${i}`};insert.run(row.id,row.id,row.name,JSON.stringify(row));evidence.run(`e-${row.id}`,row.id);}f.sqlite.exec('COMMIT');assert.equal((await s.getFundingRecords(f.db,at)).length,521);f.sqlite.prepare("UPDATE content_records SET payload_json=json_set(payload_json,'$.windows[0].closesOn','2026-02-30') WHERE id=?").run(base.id);await assert.rejects(()=>s.getFundingRecords(f.db,at),/needs review/);
});

test('funding web discovery persists only pending candidates once per local day', async () => {
 const fixture = catalogueFixture();
 const monitor = fixture.load('lib/funding/monitor.ts');
 await fixture.load('lib/funding/server.ts').getFundingRecords(fixture.db, at);
 fixture.sqlite.prepare("UPDATE funding_source_checks SET next_check_at='2099-01-01'").run();
 fixture.setSetting('FUNDING_SEARCH_API_KEY', 'test-token');
 let requests = 0;
 const fetcher = async (url, options) => {
  requests++;
  assert.equal(url.origin, 'https://api.search.brave.com');
  assert.equal(options.headers['X-Subscription-Token'], 'test-token');
  return Response.json({ web: { results: [
   { title: 'Engineering bursary', url: 'https://provider.example.org/bursary?id=5&utm_source=search' },
   { title: 'Duplicate bursary', url: 'https://provider.example.org/bursary?id=5#apply' },
   { title: 'Private bursary', url: 'https://localhost/bursary' },
  ] } });
 };
 const probe = await monitor.runFundingMonitor(fixture.db, fetcher, at);
 assert.deepEqual(probe.discovery, { status: "connection_verified", queued: 0 });
 assert.equal(fixture.sqlite.prepare("SELECT COUNT(*) AS n FROM funding_discoveries").get().n, 0);
 fixture.setSetting("FUNDING_SEARCH_STORE_RESULTS", "true");
 const result = await monitor.runFundingMonitor(fixture.db, fetcher, at);
 assert.deepEqual(result.discovery, { status: 'completed', queued: 1 });
 assert.deepEqual(fixture.sqlite.prepare(
  "SELECT source_id, url, status FROM funding_discoveries",
 ).all().map(row => ({ ...row })), [
  { source_id: 'web-search', url: 'https://provider.example.org/bursary?id=5', status: 'pending' },
 ]);
 assert.equal(result.notifications, 0);
 const second = await monitor.runFundingMonitor(fixture.db, fetcher, at);
 assert.equal(second.discovery.status, 'already_checked_today');
 assert.equal(requests, 2);
});
