import { admissionScoreRules } from "../admission-rules";
import { MAX_PROFILE_SUBJECTS } from "../academic-profile-subjects";
import { canonicalSubjectId, getSubjectDefinition, isSubjectMarks, validateSubjectMarks } from "../coursecompass";
import { comparisonFit, type Marks, type Selection } from "./comparison";
import { formatRand, sourceReviewDue, type CatalogueOffering } from "./model";

export type ScenarioFit = ReturnType<typeof comparisonFit>;
export type ScenarioComparison = {
  baseline: ScenarioFit; scenario: ScenarioFit; scoreDelta: number|null; statusChanged: boolean;
  firstBlocker: string|null; baselineBlocker: string|null; resolvedRequirements: string[];
  newRequirements: string[]; improvedScoreStillBlocked: boolean; issues: string[];
};

/** Every editor starts from a detached working copy. No profile object is changed. */
export function copyMarks(marks: Marks): Marks {
  return {...marks, subjects: marks.subjects.map(subject=>({...subject, subjectId:canonicalSubjectId(subject.subjectId)}))};
}

// An incomplete set can still explain missing evidence. Contradictory combinations cannot be scored.
export function scenarioIssues(marks: Marks): string[] {
  const issues = validateSubjectMarks(marks?.subjects).map(issue=>issue.message);
  if (!isSubjectMarks(marks?.subjects)) return [...new Set(issues.length?issues:["Use subject names and percentage marks in the expected format."])];
  const subjects = marks.subjects;
  if (!subjects.length) issues.push("Enter at least one subject mark.");
  if (subjects.length>MAX_PROFILE_SUBJECTS) issues.push(`Use no more than ${MAX_PROFILE_SUBJECTS} subjects.`);
  if (subjects.some(subject=>!Number.isInteger(subject.mark))) issues.push("Use whole percentage marks from 0 to 100.");
  if (subjects.some(subject=>!getSubjectDefinition(subject.subjectId))) issues.push("Choose a recognised subject before using an automated scenario.");
  if (subjects.some(subject=>subject.subjectId.length>100 || (subject.subjectName?.length??0)>100)) issues.push("Keep subject names under 100 characters.");
  const ids = subjects.map(subject=>canonicalSubjectId(subject.subjectId));
  if (ids.filter(id=>["mathematics","mathematical-literacy","technical-mathematics"].includes(id)).length>1)
    issues.push("Choose only one Mathematics subject.");
  const languages = subjects.filter(subject=>["home-language","first-additional-language"].includes(canonicalSubjectId(subject.subjectId)))
    .map(subject=>subject.subjectName?.trim().toLowerCase().replace(/\s+(home|first additional) language$/, "").trim())
    .filter((name):name is string=>!!name && !["other","home language","first additional language"].includes(name));
  if(new Set(languages).size!==languages.length) issues.push("Choose different home and additional languages.");
  return [...new Set(issues)];
}

function methodHold(selection:Selection):string|null {
  if(selection.hold) return selection.hold;
  const ruleId=selection.offering.requirements.ruleId;
  if(ruleId===null) return "No automated score for this route. Confirm its recorded entry conditions with the provider.";
  if(!admissionScoreRules.some(rule=>rule.id===ruleId)) return "No matching score method is available for this programme. Confirm with the provider.";
  return null;
}
function fitFor(selection:Selection,marks:Marks|null):ScenarioFit {
  return marks && !methodHold(selection) && !scenarioIssues(marks).length ? comparisonFit(selection,copyMarks(marks)) : null;
}
function blocker(selection:Selection,fit:ScenarioFit,issues:string[]):string|null {
  return issues[0] ?? methodHold(selection) ?? fit?.requirementsNotMet[0] ?? fit?.missingInformation[0] ??
    (fit?null:"No reliable assessment is available. Confirm the marks and programme evidence.");
}
const requirementKey=(text:string)=>/^APS\s/.test(text)?"APS":
  /^(An accepted .* HL\/FAL result|Recorded language minimum)/.test(text)?"language":
  /^(A bachelor's-entry|Bachelor's-entry status)/.test(text)?"bachelors-entry":
  text.includes(":")?text.split(":")[0]:text;

export function scenarioComparison(selection:Selection,baselineMarks:Marks,scenarioMarks:Marks):ScenarioComparison {
  const baselineIssues=scenarioIssues(baselineMarks),changedIssues=scenarioIssues(scenarioMarks);
  const baseline=fitFor(selection,baselineMarks),scenario=fitFor(selection,scenarioMarks);
  const scoreDelta=baseline?.scoreComplete && scenario?.scoreComplete && baseline.score!==null && scenario.score!==null
    ? Math.round((scenario.score-baseline.score)*10)/10 : null;
  const before=baseline?.requirementsNotMet??[],after=scenario?.requirementsNotMet??[];
  return {baseline,scenario,scoreDelta,statusChanged:!!baseline && !!scenario && baseline.status!==scenario.status,
    baselineBlocker:blocker(selection,baseline,baselineIssues),firstBlocker:blocker(selection,scenario,changedIssues),
    resolvedRequirements:baseline && scenario ? scenario.requirementsMet.filter(text=>before.some(previous=>requirementKey(previous)===requirementKey(text))) : [],
    newRequirements:baseline && scenario ? after.filter(text=>!before.some(previous=>requirementKey(previous)===requirementKey(text))) : [],
    improvedScoreStillBlocked:scoreDelta!==null && scoreDelta>0 && after.some(text=>!/^APS\s/.test(text)),
    issues:[...baselineIssues.map(issue=>"Baseline: "+issue),...changedIssues.map(issue=>"Scenario: "+issue)]};
}

export type AlternativeFilters={province?:string;mode?:string;maxCostCents?:number;field?:string};
export type AlternativeRoute={
  selection:Selection; fit:ScenarioFit; reasons:string[]; missingEvidence:string[]; lowerCost:boolean;
  estimatedCostCents:number|null; relation:"same_field"|"related_trade"|"selected_field";
};
type Cost={min:number;max:number;year:number;estimated:boolean};
function currentCost(row:CatalogueOffering):Cost|null {
  if(row.fees.year===row.intakeYear){
    if(row.fees.publishedRange) return {min:row.fees.publishedRange.minCents,max:row.fees.publishedRange.maxCents,year:row.fees.year,estimated:false};
    if(row.fees.publishedEstimateCents!==null) return {min:row.fees.publishedEstimateCents,max:row.fees.publishedEstimateCents,year:row.fees.year,estimated:false};
  }
  const scenario=row.fees.scenario;
  return scenario?.year===row.intakeYear?{min:scenario.minCents,max:scenario.maxCents,year:scenario.year,estimated:true}:null;
}
function comparableCosts(a:CatalogueOffering,b:CatalogueOffering,left:Cost,right:Cost){
  // Equal categories do not establish equal coverage. Never compare incompatible fee bases or assumed uplifts as a verified saving.
  return !left.estimated && !right.estimated && left.year===right.year &&
    a.fees.scope===b.fees.scope && a.fees.inclusions===b.fees.inclusions &&
    a.confidence?.fees!=="unknown" && b.confidence?.fees!=="unknown";
}
function relationTo(row:CatalogueOffering,preferred:CatalogueOffering,field?:string):AlternativeRoute["relation"]|null {
  if(field) return row.studyField===field ? row.studyField===preferred.studyField?"same_field":"selected_field":null;
  if(row.studyField===preferred.studyField)return "same_field";
  // This is a broad subject-area suggestion, never an articulation or equivalence statement.
  if([row.studyField,preferred.studyField].includes("engineering") && [row.studyField,preferred.studyField].includes("artisan-trades"))return "related_trade";
  return null;
}

/** Call with the server's published catalogue only. Missing evidence is carried into every suggestion. */
export function alternativeRoutes(rows:Selection[],preferredId:string,marks:Marks|null,filters:AlternativeFilters={}):AlternativeRoute[] {
  const preferred=rows.find(row=>row.offering.id===preferredId)?.offering;
  if(!preferred || (marks && scenarioIssues(marks).length) || (filters.maxCostCents!==undefined &&
    (!Number.isFinite(filters.maxCostCents)||filters.maxCostCents<0)))return [];
  const preferredCost=currentCost(preferred),seen=new Set<string>();
  const matches:AlternativeRoute[]=[];
  for(const selection of rows){
    const row=selection.offering,relation=relationTo(row,preferred,filters.field);
    if(seen.has(row.id) || row.id===preferredId || row.intakeYear!==preferred.intakeYear || !relation) continue;
    seen.add(row.id);
    if(filters.province && row.province!==filters.province || filters.mode && row.studyMode!==filters.mode)continue;
    const cost=currentCost(row);
    if(filters.maxCostCents!==undefined && (!cost || cost.max>filters.maxCostCents))continue;
    const fit=fitFor(selection,marks),missingEvidence:string[]=[];
    const reasons=[relation==="same_field"?"Shares your preferred study field: "+row.studyField.replaceAll("-"," ")+".":
      relation==="selected_field"?"Matches the study field you selected.":"Related practical training area. This is a separate qualification; no transfer or articulation is implied."];
    reasons.push(`${row.campus}, ${row.province} · ${row.studyMode} · ${row.intakeYear}.`);
    if(fit?.status==="minimums_appear_met")reasons.push("Your working marks meet the recorded academic minimums. Selection and available places still need provider confirmation.");
    else if(fit?.requirementsNotMet.length)reasons.push("Entry gap to review: "+fit.requirementsNotMet[0]);
    else if(!marks)missingEvidence.push("Add your working marks to check recorded entry requirements.");
    if(fit?.missingInformation.length)missingEvidence.push(...fit.missingInformation);
    const hold=methodHold(selection);
    if(hold)missingEvidence.push(hold);
    if(sourceReviewDue(row))missingEvidence.push("The programme source needs a fresh review.");
    if(row.confidence?.location==="provider context")missingEvidence.push("The recorded campus is provider context; confirm the teaching or workplace site.");
    if(row.requirements.ruleId===null)missingEvidence.push("Provider assessment is required. Exact mark floors and placement conditions are not verified.");
    if(!cost)missingEvidence.push("No current numerical fee estimate is available. This route cannot be identified as cheaper.");
    else if(cost.estimated){
      reasons.push(`Upper planning fee estimate: ${formatRand(cost.max)} for ${cost.year}.`);
      missingEvidence.push("The fee range is a planning assumption, not a provider quotation. Living and other costs may be additional.");
    } else reasons.push(`Published fee upper amount: ${formatRand(cost.max)} for ${cost.year}; check the recorded scope and inclusions.`);
    const lowerCost=!!cost && !!preferredCost && comparableCosts(row,preferred,cost,preferredCost) && cost.max<preferredCost.min;
    if(lowerCost)reasons.push("Lower published fee amount on the same recorded fee basis; confirm the final quote and total costs.");
    else if(cost && preferredCost)missingEvidence.push("A lower total study cost has not been established. Fee scope, living costs and final quotations still need checking.");
    if(row.application.status==="closed")missingEvidence.push("The recorded application window is closed. Ask the provider about another intake; no late entry is assumed.");
    else if(row.application.status==="unknown")missingEvidence.push("Current application availability has not been verified.");
    matches.push({selection,fit,reasons,missingEvidence:[...new Set(missingEvidence)],lowerCost,estimatedCostCents:cost?.max??null,relation});
  }
  const score=(fit:ScenarioFit)=>fit?.status==="minimums_appear_met"?2:fit?.status==="minimums_not_met"?1:0;
  return matches.sort((a,b)=>score(b.fit)-score(a.fit) || Number(b.relation==="same_field")-Number(a.relation==="same_field") ||
    Number(b.lowerCost)-Number(a.lowerCost) || a.selection.offering.name.localeCompare(b.selection.offering.name) ||
    a.selection.offering.id.localeCompare(b.selection.offering.id));
}
