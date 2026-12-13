import { getD1 } from "@/db/runtime";
import { contributionFieldsSchema, type ContributionFields } from "./contribution-fields";
import { ContributionError, isSeededSource, sourceKey, validateForSubmission } from "./contribution-content";
import { digest, publisherHosts } from "./health";
import { getPublishedResources } from "./published";

const inputSchema = contributionFieldsSchema.omit({
  kind: true, resourceId: true, field: true, value: true, reason: true,
});
type Candidate = { index: number; title: string; result: string; fields?: ContributionFields; key?: string; id?: string };

function validateRow(input: unknown, index: number): Candidate {
  const parsed = inputSchema.safeParse(input);
  const invalid = (result: string) => ({ index, title: parsed.data?.title ?? "", result });
  if (!parsed.success) return invalid(parsed.error.issues[0].path.join(".") + " " + parsed.error.issues[0].message.slice(0,100));
  const fields: ContributionFields = { ...parsed.data, kind: "link" };
  try {
    validateForSubmission(fields);
  } catch (error) {
    if (error instanceof ContributionError) return invalid(error.message);
    throw error;
  }
  const url = new URL(fields.sourceUrl!);
  if (!publisherHosts.includes(url.hostname)) return invalid("Publisher domain needs source registration.");
  if (fields.type === "Past paper set") return invalid("Paired sets need individual verified assets in the release manifest.");
  if (fields.type === "Prospectus" && (!fields.institution || !fields.year)) return invalid("A prospectus needs an institution and edition year.");
  if (fields.format === "institution" && !fields.institution) return invalid("Name the institution that controls access.");
  if (fields.type === "Workbook" && (!fields.level || !fields.language)) return invalid("Add the workbook level and language.");
  if (fields.collection === "funding" && !["Funding reference", "Funding guide"].includes(fields.type ?? "")) {
    return invalid("Use funding source review for awards, dates and eligibility.");
  }
  const key = sourceKey(url.href);
  if (isSeededSource(key)) return invalid("Already in the reviewed release.");
  return { index, result: "Ready", title: fields.title!, fields, key };
}

export async function reviewIntake(rows: unknown[], actorId: string, preview?: string) {
  if (!rows.length || rows.length > 25) throw new ContributionError(422, "BATCH_SIZE", "Choose 1 to 25 publisher links.");
  const db = getD1();
  const candidates = rows.map((row, index) => validateRow(row, index + 1));
  const hash = await digest(JSON.stringify(rows));
  if (preview !== undefined && preview !== hash) {
    throw new ContributionError(409, "CHANGED_MANIFEST", "Run a new preview after changing the batch.");
  }
  const keys = candidates.flatMap(({ key }) => key ? [key] : []);
  const existing = keys.length ? await db.prepare(
    `SELECT source_key AS key FROM resource_contributions WHERE source_key IN (${keys.map(() => "?").join(",")})
     AND (status IN ('submitted', 'in_review', 'changes_requested', 'published') OR
          EXISTS (SELECT 1 FROM resource_contribution_editions WHERE contribution_id = resource_contributions.id))`,
  ).bind(...keys).all<{ key: string }>() : { results: [] };
  const blocked = new Set(existing.results.map((entry) => entry.key));
  for (const resource of await getPublishedResources(db)) {
    if (resource.sourceUrl.startsWith("https:")) blocked.add(sourceKey(resource.sourceUrl));
  }
  const processed = await db.prepare(
    `SELECT json_extract(detail_json, '$.row') AS position FROM resource_contribution_events
     WHERE action = 'import' AND json_extract(detail_json, '$.batch') = ?`,
  ).bind(hash).all<{ position: number }>();
  const previousRows = new Set(processed.results.map((event) => event.position));
  const seen = new Set<string>();
  const ready: Candidate[] = [];
  for (const item of candidates) {
    if (!item.key) continue;
    if (blocked.has(item.key)) item.result = "Previously staged or published.";
    else if (previousRows.has(item.index)) item.result = "Already processed.";
    else if (seen.has(item.key)) item.result = "Duplicate in this batch.";
    else ready.push(item);
    seen.add(item.key);
  }
  if (preview !== undefined && ready.length) {
    const timestamp = new Date().toISOString();
    const writes = ready.flatMap((item) => {
      const id = crypto.randomUUID();
      item.id = id;
      const event = crypto.randomUUID();
      return [
        db.prepare(
          `INSERT INTO resource_contributions
           (id,kind,status,resource_id,payload_json,source_key,revision,last_event_id,feedback,consent_version,created_at,submitted_at,updated_at)
           SELECT ?, 'link','submitted', ?, ?, ?, 1, ?, '', 'editorial-link-v1', ?, ?, ?
           WHERE NOT EXISTS (SELECT 1 FROM resource_contributions WHERE source_key = ?
             AND (status IN ('submitted','in_review','changes_requested','published') OR
             EXISTS (SELECT 1 FROM resource_contribution_editions WHERE contribution_id = resource_contributions.id)))
           AND NOT EXISTS (SELECT 1 FROM resource_contribution_events WHERE action = 'import' AND
             json_extract(detail_json, '$.batch') = ? AND json_extract(detail_json, '$.row') = ?)`,
        ).bind(id, "library-" + id, JSON.stringify(item.fields), item.key, event, timestamp, timestamp, timestamp, item.key, hash, item.index),
        db.prepare(
          `INSERT INTO resource_contribution_events (id, contribution_id, actor_id, action, status, detail_json, created_at)
           SELECT ?, id, ?, 'import', 'submitted', ?, ? FROM resource_contributions WHERE id = ? AND last_event_id = ?`,
        ).bind(event, actorId, JSON.stringify({ batch: hash, row: item.index, evidence: "Editorial batch " + hash.slice(0, 12) + " · Row " + item.index }), timestamp, id, event),
      ];
    });
    const results = await db.batch(writes);
    ready.forEach((item, index) => {
      if (results[index * 2].meta.changes === 1) item.result = "Staged";
      else {
        item.result = "Already processed.";
        delete item.id;
      }
    });
  }
  return {
    preview: hash,
    items: candidates.map(({ index, title, result, fields, id }) => ({
      index, title, result, id, publisher: fields?.publisher, url: fields?.sourceUrl,
      detail: fields && [fields.type, fields.year, fields.level, fields.language].filter(Boolean).join(" · "),
    })),
  };
}
