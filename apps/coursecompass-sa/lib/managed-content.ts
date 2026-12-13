import { getD1, parseJson } from "@/db/runtime";

export interface PublishedContentRecord {
  id: string;
  recordType: string;
  slug: string;
  title: string;
  payload: Record<string, unknown>;
  updatedAt: string;
  sourceTitle: string;
  sourceUrl: string;
  sourceOrganisation: string;
  academicYear: string;
  lastVerifiedAt: string;
}

interface PublishedContentRow {
  id: string;
  recordType: string;
  slug: string;
  title: string;
  payloadJson: string;
  updatedAt: string;
  sourceTitle: string;
  sourceUrl: string;
  sourceOrganisation: string;
  academicYear: string;
  lastVerifiedAt: string;
}

const supportedRecordTypes = new Set(["institution", "programme", "aps_rule", "career", "bursary", "scholarship", "learnership", "deadline", "guide"]);

export async function getPublishedContent(recordType: string, strict = false, database?: D1Database): Promise<PublishedContentRecord[]> {
  if (!supportedRecordTypes.has(recordType)) return [];
  try {
    const rows = await (database ?? getD1()).prepare(
      `SELECT c.id, c.record_type AS recordType, c.slug, c.title,
        c.payload_json AS payloadJson, c.updated_at AS updatedAt,
        v.source_title AS sourceTitle, v.source_url AS sourceUrl,
        v.source_organisation AS sourceOrganisation, v.academic_year AS academicYear,
        v.last_verified_at AS lastVerifiedAt
       FROM content_records c
       JOIN verification_records v ON v.record_type = c.record_type AND v.record_id = c.id
       WHERE c.record_type = ? AND c.status = 'verified' AND c.is_active = 'true'
         AND v.status = 'verified'
       ORDER BY c.title ASC LIMIT 501`,
    ).bind(recordType).all<PublishedContentRow>();
    if (strict && rows.results.length > 500) throw new Error("Publication review limit exceeded");
    return rows.results.slice(0,500).map(({ payloadJson, ...row }) => ({
      ...row,
      payload: parseJson<Record<string, unknown>>(payloadJson, {}),
    }));
  } catch (error) {
    if (strict) throw error;
    // Public static research remains available if a local preview has no D1 binding.
    return [];
  }
}

export async function getPublishedContentRecord(recordType: string, slug: string): Promise<PublishedContentRecord | null> {
  const records = await getPublishedContent(recordType);
  return records.find((record) => record.slug === slug) ?? null;
}

export function contentText(payload: Record<string, unknown>, key: string, fallback: string): string {
  const value = payload[key];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function contentTags(payload: Record<string, unknown>, key = "tags"): string[] {
  const value = payload[key];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).map((item) => item.trim()).slice(0, 12)
    : [];
}
