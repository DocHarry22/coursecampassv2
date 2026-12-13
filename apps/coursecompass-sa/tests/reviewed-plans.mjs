// Independent acceptance data. Never import production features, tiers, gates or dependencies.
// Keep the immutable five-audience reference even when new features are approved.
import original from "../lib/access/reference-v44.json" with {type:"json"};
import stage06 from "../lib/access/reference-v51.json" with {type:"json"};
import assert from "node:assert/strict";
export const historical=Object.freeze(original);
export const historicalV51=Object.freeze(stage06);
export const audiences=["guest","free","plus","pro","ultra","inspection"];
export const reviewed={
  additions:{resource_library:["free","available"],study_pack:["free","available"]}, amendments:{mobile_application_companion:["ultra","preview"],shared_study_plan:["ultra","preview"],application_readiness_check:["ultra","preview"],comparison_pack:["ultra","preview"],shortlist_change_monitor:["pro","preview"],personalised_reminders:["pro","preview"],saved_search_updates:["pro","preview"],change_digest:["pro","preview"],
    calendar_export:["pro","available"],application_timeline:["pro","available"],
    provider_document_checklists:["pro","available"],personal_deadline_calendar:["pro","available"],course_comparison:["plus","available"],intake_comparison:["plus","available"],
    funding_comparison:["plus","available"],total_cost_comparison:["plus","available"],residence_comparison:["plus","available"],
    subject_scenarios:["plus","available"],pathway_alternatives:["plus","available"],planning_scenarios:["plus","available"]}, size:49,
  included:[25,25,33,41,49,49],allowed:[17,25,33,41,48,48],
};
export const candidate={...historical,...reviewed.additions,...reviewed.amendments};
// Approved simulation only. Pro gains fictional pairing, never real portal support.
export const moved={...candidate,paired_application_companion:["pro","preview"]};
export const movedTotals={size:49,included:[25,25,33,42,49,49],allowed:[17,25,33,42,48,48]};
const privateIds="mobile_application_companion shared_study_plan application_readiness_check comparison_pack shortlist_change_monitor personalised_reminders saved_search_updates change_digest personal_deadline_calendar provider_document_checklists application_timeline calendar_export course_comparison intake_comparison funding_comparison total_cost_comparison residence_comparison subject_scenarios pathway_alternatives planning_scenarios academic_profile saved_choices private_application_profile guided_application manual_application_tracker funding_watch account_data_controls source_corrections paired_application_companion reusable_preparation_packs editable_pdf_drafts".split(" ");
export function expected(mode,id,matrix=candidate){
  const [minimumPlan,status]=matrix[id];
  const included=Math.max(1,audiences.indexOf(mode))>=audiences.indexOf(minimumPlan);
  const code=status==="planned"||status==="unavailable"?403:mode==="guest"&&(privateIds.includes(id)||minimumPlan!=="free")?401:included?200:403;
  return {minimumPlan,status,included,code,allowed:code===200};
}
export function checkFixture(){
  assert.equal(Object.keys(historical).length,47);
  assert.equal(Object.keys(candidate).length,reviewed.size);
  assert.equal(Object.keys(historicalV51).length,49);
  assert.equal(audiences.slice(0,5).length*Object.keys(historicalV51).length,245);
  assert.deepEqual(Object.keys(candidate).filter(id=>JSON.stringify(candidate[id])!==JSON.stringify(historicalV51[id])).sort(),["application_readiness_check","application_timeline","calendar_export","change_digest","comparison_pack","funding_comparison","mobile_application_companion","pathway_alternatives","personal_deadline_calendar","personalised_reminders","planning_scenarios","provider_document_checklists","residence_comparison","saved_search_updates","shared_study_plan","shortlist_change_monitor","subject_scenarios","total_cost_comparison"]);
  assert.equal(audiences.slice(0,5).length*Object.keys(historical).length,235);
  for(const id in reviewed.additions)assert.ok(!Object.hasOwn(historical,id));
  for(const id in reviewed.amendments)assert.ok(Object.hasOwn(historical,id));
}
