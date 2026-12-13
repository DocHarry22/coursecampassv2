import { getD1 } from "@/db/runtime";
import { STUDY_RELEASE, studyRoutes } from "./study-routes";
import pilot from "./pilot.json";
import expansion from "./gauteng-engineering.json";
import { offeringSchema, offeringKeys, type OfferingIdentity, type CatalogueOffering } from "./model";

export const CATALOGUE_RELEASE = "nwu-engineering-2027-v1";
export const EXPANSION_RELEASE = "gauteng-engineering-2027-v1";
const releases = [{id:CATALOGUE_RELEASE, offerings:pilot}, {id:EXPANSION_RELEASE, offerings:expansion}, {id:STUDY_RELEASE, offerings:studyRoutes}];
const actor = "release:coursecompass-catalogue";
// Include archived options so a renamed ID cannot silently restore a withdrawal.
export async function existingKeys(database:D1Database, cycle:number, exceptId="") {
  const rows = await database.prepare(`
    SELECT json_extract(payload_json,'$.programmeId') AS programmeId,
      json_extract(payload_json,'$.officialProgrammeCode') AS officialProgrammeCode, json_extract(payload_json,'$.name') AS name,
      json_extract(payload_json,'$.institutionId') AS institutionId, json_extract(payload_json,'$.campus') AS campus,
      json_extract(payload_json,'$.studyMode') AS studyMode, json_extract(payload_json,'$.intakeYear') AS intakeYear
    FROM content_records WHERE record_type='programme' AND json_valid(payload_json)
      AND json_extract(payload_json,'$.intakeYear')=? AND id<>?`).bind(cycle,exceptId).all<OfferingIdentity>();
  return new Set(rows.results.flatMap(offeringKeys));
}

// A bounded data bootstrap, outside schema migrations. It only inserts the
// reviewed release bundle; no public request can supply content or overwrite edits.
export async function ensurePilotCatalogue(database = getD1()) {
  for (const release of releases) {
  const marker = await database.prepare("SELECT key FROM platform_settings WHERE key = ?").bind(`catalogue:${release.id}`).first();
  if (marker) continue;
  const now = new Date().toISOString();
  const statements: D1PreparedStatement[] = [];
  const existing = release.id === STUDY_RELEASE ? await existingKeys(database,studyRoutes[0].intakeYear) : new Set<string>();
  for (const raw of release.offerings) {
    const offering = offeringSchema.parse(raw);
    if (offeringKeys(offering).some(key=>existing.has(key))) continue;
    const payload = { ...raw, name: offering.name, qualificationType: offering.qualificationType, academicYear: String(offering.intakeYear), officialSourceUrl: offering.officialCourseUrl, admissionsSourceUrl: offering.officialCourseUrl, feesSourceUrl: offering.fees.sourceUrl, apsRequirement: offering.requirements.minimumAps };
    statements.push(database.prepare("INSERT OR IGNORE INTO content_records (id, record_type, slug, title, payload_json, status, is_active, created_by_email, updated_by_email, created_at, updated_at) VALUES (?, 'programme', ?, ?, ?, 'verified', 'true', ?, ?, ?, ?)").bind(offering.id, offering.id, offering.name, JSON.stringify(payload), actor, actor, now, now));
    const evidence = offering.sources.find((source)=>source.kind === "requirements")!;
    statements.push(database.prepare("INSERT OR IGNORE INTO verification_records (id, record_type, record_id, status, source_title, source_url, source_organisation, academic_year, last_verified_at, verified_by_email, notes, created_at, updated_at) SELECT ?, 'programme', id, 'verified', ?, ?, ?, ?, ?, ?, ?, ?, ? FROM content_records WHERE id = ? AND created_by_email = ? AND json_extract(payload_json, '$.seedRelease') = ?").bind(`evidence:${offering.id}`, evidence.title, evidence.url, offering.institutionName, String(offering.intakeYear), offering.reviewedOn, actor, "CourseCompass source review of independently compiled facts. Not institutional endorsement. Fees are separately labelled scenarios, ranges or unverified amounts. See each record for identifier and source-access limits.", now, now, offering.id, actor, release.id));
  }
  if (release.id === CATALOGUE_RELEASE) statements.push(database.prepare("INSERT OR IGNORE INTO content_records (id, record_type, slug, title, payload_json, status, is_active, created_by_email, updated_by_email, created_at, updated_at) VALUES ('cc-nwu-electromechanical-review', 'programme', 'nwu-electromechanical-intake-review', 'Electromechanical Engineering — intake confirmation required', ?, 'pending_verification', 'false', ?, ?, ?, ?)").bind(JSON.stringify({ institutionId: "nwu", name: "Electromechanical Engineering", qualificationType: "bachelors-degree", academicYear: "2027", officialCourseUrl: "https://engineering.nwu.ac.za/engineering/undergraduate", additionalRequirements: "Faculty index and 2026 yearbook list this field; the inspected 2027 prospectus omits it. Confirm intake before publishing. Do not infer closure." }), actor, actor, now, now));
  statements.push(database.prepare("INSERT OR IGNORE INTO platform_settings (key, value_json, updated_by_email, updated_at) VALUES (?, ?, ?, ?)").bind(`catalogue:${release.id}`, JSON.stringify({ release: release.id, sourceCheckedOn: release.offerings[0].reviewedOn }), actor, now));
  statements.push(database.prepare("INSERT OR IGNORE INTO audit_logs (id, actor_email, action, entity_type, entity_id, module, detail_json, created_at) VALUES (?, ?, 'catalogue.bootstrap', 'catalogue_release', ?, 'courses', ?, ?)").bind(`catalogue:${release.id}`, actor, release.id, JSON.stringify({ expectedPublished: release.offerings.length, reviewCandidates: release.id === CATALOGUE_RELEASE ? 1 : 0, overwrite: false }), now));
  const result = await database.batch(statements);
  if (result.some((item) => !item.success)) throw new Error("Catalogue release could not be loaded.");
  }
}

export async function getPublishedOfferings(database = getD1(), bootstrap=true): Promise<CatalogueOffering[]> {
  if(bootstrap)await ensurePilotCatalogue(database);
  const result: CatalogueOffering[] = [];
  // Read in bounded pages; never silently cap the catalogue at 500 records.
  for (let offset = 0; offset <= 10000; offset += 200) {
    const page = await database.prepare(`SELECT c.id, c.payload_json AS payloadJson FROM content_records c JOIN verification_records v ON v.record_type = c.record_type AND v.record_id = c.id WHERE c.record_type = 'programme' AND c.status = 'verified' AND c.is_active = 'true' AND v.status = 'verified' AND json_valid(c.payload_json) AND json_extract(c.payload_json, '$.catalogueVersion') = 1 ORDER BY c.id LIMIT 200 OFFSET ?`).bind(offset).all<{ id: string; payloadJson: string }>();
    for (const row of page.results) {
      const parsed = offeringSchema.safeParse(JSON.parse(row.payloadJson));
      if (!parsed.success || parsed.data.id !== row.id) throw new Error("A published catalogue record needs review.");
      result.push(parsed.data);
    }
    if (page.results.length < 200) return result.sort((a, b) => a.name.localeCompare(b.name));
  }
  throw new Error("Catalogue pagination limit exceeded.");
}
export async function getPublishedOffering(id: string) {
  const rows = await getPublishedOfferings();
  const aliases = rows.filter(item=>item.programmeId===id);
  return rows.find(item=>item.id===id) ?? (aliases.length===1 ? aliases[0] : null);
}
