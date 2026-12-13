import type { CatalogueOffering } from "./model";
import type { CourseSearchParams } from "../courses/course-types";

export const fieldLabel = (value:string) => value === "bachelors-degree" ? "Bachelor’s degree" :
  value.replaceAll("-", " ").replace(/^./, c=>c.toUpperCase());
export const modeKey = (value:string) => value.toLowerCase().replaceAll(" ","-");

// A small, public projection shared by Products, course filters and search.
export function discoveryRow(item: CatalogueOffering) {
  return {
    id:item.id, name:item.name, institution:item.institutionId, provider:item.institutionName,
    campus:item.campus, province:item.province, intake:String(item.intakeYear), field:item.studyField,
    qualification:item.qualificationType, studyMode:modeKey(item.studyMode),
    aps:item.requirements.minimumAps, duration:item.durationYears, open:item.application.status==="open",
    terms:[item.name,item.officialProgrammeCode,item.institutionName,item.institutionId,item.campus,item.city,
      item.province,item.studyField,fieldLabel(item.studyField),item.qualificationType,fieldLabel(item.qualificationType),
      item.studyMode,item.intakeYear,item.studyMode==="Apprenticeship"?"trade TVET artisan":"university"].join(" ").toLowerCase()
  };
}
export type DiscoveryRow = ReturnType<typeof discoveryRow>;
export function matchesQuery(row:DiscoveryRow,query:string) {
  return query.toLowerCase().trim().split(/\s+/).every(word=>row.terms.includes(word));
}
export function catalogueCounts(rows:DiscoveryRow[]) {
  const count = (key:"provider"|"field"|"province"|"qualification"|"campus"|"intake") => {
    const counts = new Map<string,number>();
    for(const row of rows) counts.set(row[key],(counts.get(row[key])??0)+1);
    return [...counts].sort(([a],[b])=>a.localeCompare(b));
  };
  return {total:rows.length, providers:count("provider"), fields:count("field"), provinces:count("province"),
    qualifications:count("qualification"), campuses:count("campus"), intakes:count("intake"), open:rows.filter(r=>r.open).length};
}
export function matchesRoute(row:DiscoveryRow, params:Pick<CourseSearchParams,"query"|"institution"|"field"|"province"|"qualification"|"campus"|"intake"|"studyMode">) {
  return matchesQuery(row,params.query) &&
    (["institution","field","province","qualification","campus","intake","studyMode"] as const)
      .every(key=>!params[key] || row[key]===params[key]);
}
