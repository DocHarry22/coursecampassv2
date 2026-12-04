import { getD1 } from "@/db/runtime";
import pilot from "./pilot.json";
import { offeringSchema, type CatalogueOffering } from "./model";

export const CATALOGUE_RELEASE = "nwu-engineering-2027-v1";
const actor = "release:coursecompass-catalogue";
// A bounded data bootstrap, outside schema migrations. It only inserts the
// reviewed release bundle; no public request can supply content or overwrite edits.
export async function ensurePilotCatalogue(database = getD1()) {
  const marker = await database.prepare("SELECT key FROM platform_settings WHERE key = ?").bind(`catalogue:${CATALOGUE_RELEASE}`).first();
  if (marker) return;
  const now = new Date().toISOString();
  const statements: D1PreparedStatement[] = [];
  for (const raw of pilot) {
    const offering = offeringSchema.parse(raw);
    const payload = { ...raw, name: offering.name, qualificationType: offering.qualificationType, academicYear: "2027", officialSourceUrl: offering.officialCourseUrl, admissionsSourceUrl: offering.officialCourseUrl, feesSourceUrl: offering.fees.sourceUrl, apsRequirement: offering.requirements.minimumAps };
    statements.push(database.prepare("INSERT OR IGNORE INTO content_records (id, record_type, slug, title, payload_json, status, is_active, created_by_email, updated_by_email, created_at, updated_at) VALUES (?, 'programme', ?, ?, ?, 'verified', 'true', ?, ?, ?, ?)").bind(offering.id, offering.id, offering.name, JSON.stringify(payload), actor, actor, now, now));
    statements.push(database.prepare("INSERT OR IGNORE INTO verification_records (id, record_type, record_id, status, source_title, source_url, source_organisation, academic_year, last_verified_at, verified_by_email, notes, created_at, updated_at) SELECT ?, 'programme', id, 'verified', ?, ?, 'North-West University', '2027', ?, ?, ?, ?, ? FROM content_records WHERE id = ? AND created_by_email = ? AND json_extract(payload_json, '$.seedRelease') = ?").bind(`evidence:${offering.id}`, "NWU 2027 prospectus — engineering table", offering.officialCourseUrl, offering.reviewedOn, actor, "CourseCompass source review of independently compiled facts. Not institutional endorsement. Fees are separately labelled estimates; current programme code remains unknown.", now, now, offering.id, actor, CATALOGUE_RELEASE));
  }
  statements.push(database.prepare("INSERT OR IGNORE INTO content_records (id, record_type, slug, title, payload_json, status, is_active, created_by_email, updated_by_email, created_at, updated_at) VALUES ('cc-nwu-electromechanical-review', 'programme', 'nwu-electromechanical-intake-review', 'Electromechanical Engineering — intake confirmation required', ?, 'pending_verification', 'false', ?, ?, ?, ?)").bind(JSON.stringify({ institutionId: "nwu", name: "Electromechanical Engineering", qualificationType: "bachelors-degree", academicYear: "2027", officialCourseUrl: "https://engineering.nwu.ac.za/engineering/undergraduate", additionalRequirements: "Faculty index and 2026 yearbook list this field; the inspected 2027 prospectus omits it. Confirm intake before publishing. Do not infer closure." }), actor, actor, now, now));
  statements.push(database.prepare("INSERT OR IGNORE INTO platform_settings (key, value_json, updated_by_email, updated_at) VALUES (?, ?, ?, ?)").bind(`catalogue:${CATALOGUE_RELEASE}`, JSON.stringify({ release: CATALOGUE_RELEASE, sourceCheckedOn: "2026-12-04" }), actor, now));
  statements.push(database.prepare("INSERT OR IGNORE INTO audit_logs (id, actor_email, action, entity_type, entity_id, module, detail_json, created_at) VALUES (?, ?, 'catalogue.bootstrap', 'catalogue_release', ?, 'courses', ?, ?)").bind(`catalogue:${CATALOGUE_RELEASE}`, actor, CATALOGUE_RELEASE, JSON.stringify({ expectedPublished: 6, reviewCandidates: 1, overwrite: false }), now));
  const result = await database.batch(statements);
  if (result.some((item) => !item.success)) throw new Error("Catalogue release could not be loaded.");
}

export async function getPublishedOfferings(database = getD1()): Promise<CatalogueOffering[]> {
  await ensurePilotCatalogue(database);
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
export async function getPublishedOffering(id: string) { return (await getPublishedOfferings()).find((item) => item.id === id || item.programmeId === id) ?? null; }
