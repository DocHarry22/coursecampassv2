import {getD1} from "@/db/runtime";
import type {CatalogueOffering} from "@/lib/catalogue/model";
import type {Plan,PlanKind,StoredPlan} from "./model";

export type PlanRow={id:string;name:string;kind:PlanKind;revision:number;choices_json:string;baseline_json:string|null;
  scenario_json:string|null;created_at:string;updated_at:string};
export const planColumns="id,name,kind,revision,choices_json,baseline_json,scenario_json,created_at,updated_at";
export function fromRow(row:PlanRow):StoredPlan{
  return {id:row.id,name:row.name,kind:row.kind,revision:row.revision,choices:JSON.parse(row.choices_json),
    baseline:row.baseline_json?JSON.parse(row.baseline_json):null,scenario:row.scenario_json?JSON.parse(row.scenario_json):null,
    createdAt:row.created_at,updatedAt:row.updated_at};
}
export async function listStoredPlans(owner:string,database=getD1()):Promise<StoredPlan[]>{
  const rows=await database.prepare(`SELECT ${planColumns} FROM planning_scenarios WHERE owner_id=? ORDER BY updated_at DESC,id LIMIT 20`)
    .bind(owner).all<PlanRow>();
  return rows.results.map(fromRow);
}
export async function getStoredPlan(owner:string,id:string,database=getD1()):Promise<StoredPlan|null>{
  const row=await database.prepare(`SELECT ${planColumns} FROM planning_scenarios WHERE owner_id=? AND id=?`)
    .bind(owner,id).first<PlanRow>();
  return row?fromRow(row):null;
}
export const planChoices=(rows:CatalogueOffering[])=>rows.map(({id,name,institutionName,campus,intakeYear})=>({id,name,institutionName,campus,intakeYear}));
export function withAvailability(plan:StoredPlan,rows:CatalogueOffering[]):Plan{
  const current=new Set(rows.map(r=>r.id));
  return {...plan,choices:plan.choices.map(choice=>({...choice,available:current.has(choice.id)}))};
}
