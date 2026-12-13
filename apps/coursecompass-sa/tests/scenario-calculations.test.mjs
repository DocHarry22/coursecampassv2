import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {catalogueFixture} from "./catalogue-fixture.mjs";

const {load}=catalogueFixture();
const {scenarioComparison,scenarioIssues,copyMarks,alternativeRoutes}=load("lib/catalogue/scenarios.ts");
const {scopeIssue}=load("lib/catalogue/comparison.ts");
const {offeringSchema}=load("lib/catalogue/model.ts");
const {studyRoutes}=load("lib/catalogue/study-routes.ts");
const pilot=JSON.parse(readFileSync(new URL("../lib/catalogue/pilot.json",import.meta.url)));
const engineering=JSON.parse(readFileSync(new URL("../lib/catalogue/gauteng-engineering.json",import.meta.url)));
const catalogue=[...pilot,...engineering,...studyRoutes].map(row=>offeringSchema.parse(row));
const selections=catalogue.map(offering=>({offering,hold:scopeIssue(offering,offering)}));
const nwu=selections.find(row=>row.offering.id==="cc-nwu-potchefstroom-chemical-contact-2027");
const up=selections.find(row=>row.offering.id==="cc-up-chemical-contact-2027");
const uj=selections.find(row=>row.offering.id==="cc-uj-civil-contact-2027");
const makeMarks=(values=[70,70,59,80,70,80,80])=>({qualificationSystem:"NSC",bachelorsEntry:true,
  subjects:["home-language","first-additional-language","mathematics","life-orientation","physical-sciences","geography","information-technology"]
    .map((subjectId,i)=>({subjectId,mark:values[i],...(i<2?{subjectName:["English Home Language","Setswana First Additional Language"][i]}:{})}))});
const setMark=(marks,id,mark)=>({...marks,subjects:marks.subjects.map(subject=>subject.subjectId===id?{...subject,mark}:subject)});
function freeze(value){if(value&&typeof value==="object"){Object.freeze(value);Object.values(value).forEach(freeze);}return value;}
const fixture=(id,cents,extra={})=>({offering:{...structuredClone(nwu.offering),id,name:id,fees:{...nwu.offering.fees,year:2027,
  publishedEstimateCents:cents,publishedRange:undefined,scenario:null,scope:"First-year tuition",inclusions:"Tuition only"},...extra},hold:null});

test("a separately labelled synthetic 60% subject threshold changes only at equality",()=>{
  const synthetic={offering:{...structuredClone(uj.offering),id:"synthetic-threshold-60",name:"Fictional threshold course",
    requirements:{...uj.offering.requirements,minimumAps:30,subjects:[{subjectId:"mathematics",minimumPercentage:60},{subjectId:"physical-sciences",minimumPercentage:50}]}},hold:null};
  const baseline=makeMarks(),scenario=setMark(baseline,"mathematics",60);
  const result=scenarioComparison(synthetic,baseline,scenario);
  assert.equal(result.baseline.status,"minimums_not_met");
  assert.equal(result.scenario.status,"minimums_appear_met");
  assert.equal(result.scoreDelta,1);
  assert.equal(result.statusChanged,true);
  assert.match(result.baselineBlocker,/mathematics: 59%; at least 60%/);
  assert.equal(result.firstBlocker,null);
  assert.equal(result.resolvedRequirements.length,1);
  assert.equal(result.resolvedRequirements[0],"mathematics: 60% (minimum 60%).");
});

test("a higher total still reports a separate failed science floor",()=>{
  const baseline=makeMarks([70,70,59,80,49,80,80]),scenario=setMark(baseline,"mathematics",60);
  const result=scenarioComparison(uj,baseline,scenario);
  assert.ok(result.scoreDelta>0);
  assert.equal(result.scenario.status,"minimums_not_met");
  assert.match(result.firstBlocker,/physical sciences: 49%/);
  assert.equal(result.improvedScoreStillBlocked,true);
  assert.equal(result.resolvedRequirements.length,1);
  assert.match(result.resolvedRequirements[0],/mathematics/);
  assert.match(result.resolvedRequirements[0],/60% \(minimum 60%\)/);
});

test("resolved language and certificate conditions describe the new passing state",()=>{
  const baseline={...makeMarks([59,70,70,80,70,80,80]),bachelorsEntry:false};
  const scenario={...setMark(baseline,"home-language",60),bachelorsEntry:true};
  const result=scenarioComparison(uj,baseline,scenario);
  assert.equal(result.scenario.status,"minimums_appear_met");
  assert.ok(result.resolvedRequirements.some(text=>text.startsWith("Recorded language minimum")));
  assert.ok(result.resolvedRequirements.some(text=>text.startsWith("Bachelor's-entry status confirmed")));
  assert.ok(result.resolvedRequirements.every(text=>!text.includes("is required")&&!text.includes("59%")));
});

test("the capped UP score does not rise when an already top-band mark improves",()=>{
  const baseline=makeMarks([80,80,80,80,80,80,80]),scenario=setMark(baseline,"mathematics",100);
  const result=scenarioComparison(up,baseline,scenario);
  assert.equal(result.baseline.score,42);
  assert.equal(result.scenario.score,42);
  assert.equal(result.scoreDelta,0);
  assert.equal(result.statusChanged,false);
  assert.equal(result.improvedScoreStillBlocked,false);
});

test("scenario calculations and a reset copy leave an immutable baseline byte-identical",()=>{
  const baseline=freeze(makeMarks()),before=JSON.stringify(baseline);
  const scenario=copyMarks(baseline);scenario.subjects[2].mark=60;
  scenarioComparison(uj,baseline,scenario);alternativeRoutes(selections,uj.offering.id,scenario);
  const reset=copyMarks(baseline);
  assert.equal(JSON.stringify(baseline),before);assert.deepEqual(reset,baseline);
  assert.notEqual(reset.subjects,baseline.subjects);assert.notEqual(reset.subjects[0],baseline.subjects[0]);
});

test("a missing score method and held evidence cannot produce a made-up score",()=>{
  const unknown={offering:{...structuredClone(nwu.offering),requirements:{...nwu.offering.requirements,ruleId:"missing-method"}},hold:null};
  const result=scenarioComparison(unknown,makeMarks(),makeMarks());
  assert.equal(result.baseline,null);assert.equal(result.scenario,null);assert.equal(result.scoreDelta,null);
  assert.match(result.firstBlocker,/No matching score method/);
  const held=scenarioComparison({...nwu,hold:"Programme evidence is unavailable."},makeMarks(),makeMarks());
  assert.equal(held.scenario,null);assert.equal(held.firstBlocker,"Programme evidence is unavailable.");
  const invalid=scenarioComparison(nwu,makeMarks(),{...makeMarks(),subjects:[]});
  assert.equal(invalid.scenario,null);assert.match(invalid.firstBlocker,/at least one/);
});

test("incomplete and unsupported qualifications cannot be called improved eligibility",()=>{
  const baseline=makeMarks(),incomplete=setMark(baseline,"mathematics",60);
  incomplete.subjects=incomplete.subjects.filter(s=>s.subjectId!=="physical-sciences");
  const result=scenarioComparison(uj,baseline,incomplete);
  assert.equal(result.scoreDelta,null);assert.match(result.firstBlocker,/Add/);
  const unsupported=scenarioComparison(uj,baseline,{...baseline,qualificationSystem:"Other"});
  assert.equal(unsupported.scenario.status,"more_information_needed");assert.equal(unsupported.scoreDelta,null);
  assert.deepEqual(unsupported.resolvedRequirements,[]);
});

test("subject aliases are copied canonically while contradictory, invalid and duplicate combinations are rejected",()=>{
  const alias=makeMarks();alias.subjects[2].subjectId="Maths";
  assert.equal(copyMarks(alias).subjects[2].subjectId,"mathematics");
  assert.equal(scenarioIssues(alias).length,0);
  const duplicate=makeMarks();duplicate.subjects.push({subjectId:"Maths",mark:60});
  assert.match(scenarioIssues(duplicate).join(" "),/only be entered once/);
  const contradictory=makeMarks();contradictory.subjects.push({subjectId:"mathematical-literacy",mark:90});
  assert.match(scenarioIssues(contradictory).join(" "),/only one Mathematics/);
  const sameLanguage=makeMarks();sameLanguage.subjects[1].subjectName="English First Additional Language";
  assert.match(scenarioIssues(sameLanguage).join(" "),/different home and additional/);
  for(const bad of [-1,100.1,NaN])assert.ok(scenarioIssues(setMark(makeMarks(),"mathematics",bad)).length);
  const unknown=makeMarks();unknown.subjects[2].subjectId="imaginary-science";
  assert.match(scenarioIssues(unknown).join(" "),/recognised subject/);
});

test("a valid replacement subject is assessed against the course's own alternatives",()=>{
  const baseline=makeMarks(),technical=copyMarks(baseline);
  technical.subjects[2]={subjectId:"technical-mathematics",mark:70};
  assert.equal(scenarioIssues(technical).length,0);
  const ujResult=scenarioComparison(uj,baseline,technical);
  assert.equal(ujResult.scenario.status,"minimums_appear_met");
  const nwuResult=scenarioComparison(nwu,baseline,technical);
  assert.match(nwuResult.scenario.missingInformation.join(" "),/Add mathematics/);
  assert.notEqual(nwuResult.scenario.status,"minimums_appear_met");
});

test("alternatives use recorded field, location, mode and requirement gaps",()=>{
  const matches=alternativeRoutes(selections,nwu.offering.id,makeMarks(),{province:"Gauteng",mode:"Full-time"});
  assert.ok(matches.length);
  assert.ok(matches.every(match=>match.selection.offering.province==="Gauteng"&&match.selection.offering.studyMode==="Full-time"));
  assert.ok(matches.every(match=>match.relation==="same_field"));
  assert.ok(matches.some(match=>match.reasons.some(reason=>reason.startsWith("Entry gap"))));
  assert.ok(matches.every(match=>match.missingEvidence.some(text=>/window is closed/.test(text))));
});

test("existing artisan routes remain contextual suggestions with explicit missing evidence",()=>{
  const matches=alternativeRoutes(selections,nwu.offering.id,makeMarks(),{province:"Northern Cape",mode:"Apprenticeship"});
  assert.equal(matches.length,2);
  for(const match of matches){
    assert.equal(match.relation,"related_trade");assert.equal(match.fit,null);assert.equal(match.lowerCost,false);
    assert.equal(match.estimatedCostCents,null);
    assert.match(match.reasons.join(" "),/no transfer or articulation/);
    assert.match(match.missingEvidence.join(" "),/Provider assessment/);
    assert.match(match.missingEvidence.join(" "),/cannot be identified as cheaper/);
  }
});

test("an explicit field choice finds recorded routes without implying qualification equivalence",()=>{
  const matches=alternativeRoutes(selections,nwu.offering.id,makeMarks(),{field:"education"});
  assert.equal(matches.length,2);assert.ok(matches.every(match=>match.relation==="selected_field"));
  assert.ok(matches.every(match=>match.selection.offering.studyField==="education"));
});

test("unknown fees are excluded from a numerical budget and never ranked as cheaper",()=>{
  const rows=[fixture("preferred",5000000),fixture("cheaper",3000000),fixture("unknown",null)];
  const all=alternativeRoutes(rows,"preferred",null);
  assert.equal(all.find(match=>match.selection.offering.id==="unknown").lowerCost,false);
  assert.equal(all.find(match=>match.selection.offering.id==="cheaper").lowerCost,true);
  const filtered=alternativeRoutes(rows,"preferred",null,{maxCostCents:3000000});
  assert.deepEqual(filtered.map(match=>match.selection.offering.id),["cheaper"]);
  assert.equal(alternativeRoutes(rows,"preferred",null,{maxCostCents:2999999}).length,0);
  assert.equal(alternativeRoutes(rows,"preferred",null,{maxCostCents:NaN}).length,0);
});

test("a planning uplift and incompatible inclusions cannot be promoted to a verified saving",()=>{
  const preferred=fixture("preferred",5000000),different=fixture("different",3000000);
  different.offering.fees.inclusions="Tuition, accommodation and meals";
  const assumed=fixture("assumed",null);assumed.offering.fees.year=2026;
  assumed.offering.fees.scenario={year:2027,minCents:2000000,maxCents:3000000,assumption:"Synthetic estimate"};
  const matches=alternativeRoutes([preferred,different,assumed],"preferred",null);
  assert.ok(matches.every(match=>!match.lowerCost));
  assert.match(matches.find(match=>match.selection.offering.id==="assumed").missingEvidence.join(" "),/planning assumption/);
});

test("a removed reference, another intake and duplicates cannot create alternative routes",()=>{
  assert.equal(alternativeRoutes(selections,"removed-programme",makeMarks()).length,0);
  const preferred=fixture("preferred",5000000),nextYear=fixture("future",3000000,{intakeYear:2028}),choice=fixture("choice",3000000);
  const result=alternativeRoutes([preferred,nextYear,choice,choice],"preferred",null);
  assert.deepEqual(result.map(match=>match.selection.offering.id),["choice"]);
});
