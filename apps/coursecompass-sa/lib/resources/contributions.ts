import { copyPublication, readCopy } from "./documents";
import { getD1, getRuntimeSetting } from "@/db/runtime";
import { isUniqueConflict } from "@/lib/api-response";
import { getResource } from "./catalogue";
import {
  buildPublication, ContributionError, isMaterialChange, isSeededSource, publicationSchema,
  sourceKey, validateDraftLinks, validateForSubmission, type Publication,
} from "./contribution-content";
import {
  canWithdrawContribution, contributionConsentVersion, isEditableContribution,
  type Contribution, type ContributionAccountData, type ContributionDecision, type ContributionEvent,
  type ContributionFields, type ContributionKind, type ContributionStatus, type PointsEntry, type ReviewContribution,
} from "./contribution-fields";
import { getPublishedResource, getPublishedResources } from "./published";

type Row = Omit<Contribution, "fields"> & {
  ownerId: string | null;
  kind: ContributionKind;
  payload: string;
  sourceKey: string | null;
  lastEventId: string;
  consentVersion: string | null;
};

const columns = `c.id, c.owner_id AS ownerId, c.kind, c.status, c.resource_id AS resourceId,
  c.payload_json AS payload, c.source_key AS sourceKey, c.revision, c.last_event_id AS lastEventId,
  c.consent_version AS consentVersion, c.feedback, c.created_at AS createdAt, c.submitted_at AS submittedAt, c.updated_at AS updatedAt`;
const reviewable = new Set<ContributionStatus>(["submitted", "in_review", "changes_requested", "published", "declined", "withdrawn", "resolved"]);
const localDate = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Africa/Johannesburg" });

export function resourceContributionsEnabled() {
  return getRuntimeSetting("RESOURCE_CONTRIBUTIONS_ENABLED").trim().toLowerCase() !== "false";
}

function pointsCap() {
  const configured = getRuntimeSetting("RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP").trim();
  const number = Number(configured);
  return configured && Number.isInteger(number) && number >= 0 && number <= 1000 ? number : 30;
}

function view(row: Row): Contribution {
  return {
    document: row.sourceKey?.startsWith("pages:") ?? false,
    id: row.id, fields: JSON.parse(row.payload) as ContributionFields, resourceId: row.resourceId,
    status: row.status, revision: row.revision, feedback: row.feedback, createdAt: row.createdAt,
    submittedAt: row.submittedAt, updatedAt: row.updatedAt,
  };
}

async function findContribution(database: D1Database, id: string, ownerId?: string) {
  const sql = `SELECT ${columns} FROM resource_contributions c WHERE c.id = ?`;
  return (ownerId ? database.prepare(`${sql} AND c.owner_id = ?`).bind(id, ownerId)
    : database.prepare(sql).bind(id)).first<Row>();
}

const missing = () => new ContributionError(404, "CONTRIBUTION_NOT_FOUND", "This contribution is not available.");
const stale = () => new ContributionError(409, "CONTRIBUTION_CHANGED", "This contribution or its resource has changed. Refresh it before trying again.");
const duplicate = () => new ContributionError(409, "DUPLICATE_RESOURCE", "This publisher link is already in the library. Suggest a correction on the existing resource.");
const paused = () => new ContributionError(503, "CONTRIBUTIONS_PAUSED", "New contributions are temporarily paused. Your existing records are still available.");

export async function accountContributions(ownerId: string, database = getD1()): Promise<ContributionAccountData> {
  const [items, ledger] = await Promise.all([
    database.prepare(`SELECT ${columns} FROM resource_contributions c WHERE c.owner_id = ?
      ORDER BY c.updated_at DESC, c.id`).bind(ownerId).all<Row>(),
    database.prepare(`SELECT id, contribution_id AS contributionId, points, reason, created_at AS createdAt
      FROM resource_contribution_ledger WHERE owner_id = ? ORDER BY created_at DESC, rowid DESC`)
      .bind(ownerId).all<PointsEntry>(),
  ]);
  return {
    contributions: items.results.map(view), ledger: ledger.results, dailyCap: pointsCap(),
    balance: ledger.results.reduce((total, event) => total + event.points, 0),
  };
}

export async function ownerContribution(ownerId: string, id: string) {
  const row = await findContribution(getD1(), id, ownerId);
  return row ? view(row) : null;
}

function eventStatement(database: D1Database, id: string, eventId: string, actorId: string, action: string,
  timestamp: string, detail: Omit<ContributionEvent, "action" | "createdAt" | "status"> = {}) {
  return database.prepare(
    `INSERT INTO resource_contribution_events (id, contribution_id, actor_id, action, status, detail_json, created_at)
     SELECT ?, c.id, ?, ?, c.status, ?, ? FROM resource_contributions c WHERE c.id = ? AND c.last_event_id = ?`,
  ).bind(eventId, actorId, action, JSON.stringify(detail), timestamp, id, eventId);
}

async function checkDuplicateLink(key: string, database: D1Database) {
  if (isSeededSource(key) || (await getPublishedResources(database)).some(({ sourceUrl }) =>
    sourceUrl.startsWith("https:") && sourceKey(sourceUrl) === key)) throw duplicate();
}

type SaveInput = { id: string; revision?: number; fields: ContributionFields; submit: boolean };

export async function saveContribution(ownerId: string, { id, revision, fields, submit }: SaveInput) {
  if (!resourceContributionsEnabled()) throw paused();
  validateDraftLinks(fields);
  const database = getD1();
  const previous = await findContribution(database, id, ownerId);
  const payload = JSON.stringify(fields);
  if (previous?.sourceKey?.startsWith("pages:")) throw stale();
  if (previous && revision === undefined && previous.payload === payload
    && previous.status === (submit ? "submitted" : "draft")) return view(previous);
  if (revision !== undefined && !previous) throw missing();
  if (previous && (previous.revision !== revision || !isEditableContribution(previous.status)
    || previous.kind !== fields.kind)) throw stale();

  const resourceId = fields.kind === "link" ? `community-${id}` : fields.resourceId || null;
  const key = fields.kind === "link" && fields.sourceUrl ? sourceKey(fields.sourceUrl) : null;
  if (submit) {
    validateForSubmission(fields);
    if (key) await checkDuplicateLink(key, database);
    if ((fields.kind === "correction" || fields.kind === "report") && resourceId
      && !await getPublishedResource(resourceId, database)) throw new ContributionError(422, "RESOURCE_UNAVAILABLE", "Choose a resource that is currently listed.");
  }

  const timestamp = new Date().toISOString();
  const eventId = crypto.randomUUID();
  const status = submit ? "submitted" : "draft";
  const write = previous ? database.prepare(
    `UPDATE resource_contributions SET resource_id = ?, payload_json = ?, source_key = ?, status = ?,
     revision = revision + 1, last_event_id = ?, submitted_at = ?, updated_at = ?
     WHERE id = ? AND owner_id = ? AND revision = ?`,
  ).bind(resourceId, payload, key, status, eventId, submit ? timestamp : null, timestamp, id, ownerId, revision)
    : database.prepare(
      `INSERT INTO resource_contributions
       (id, owner_id, kind, status, resource_id, payload_json, source_key, revision, last_event_id,
        feedback, consent_version, created_at, submitted_at, updated_at)
       SELECT ?, ?, ?, ?, ?, ?, ?, 1, ?, '', ?, ?, ?, ?
       WHERE (SELECT COUNT(*) FROM resource_contributions WHERE owner_id = ? AND created_at >= ?) < 25
       ON CONFLICT(id) DO NOTHING`,
    ).bind(id, ownerId, fields.kind, status, resourceId, payload, key, eventId, contributionConsentVersion,
      timestamp, submit ? timestamp : null, timestamp, ownerId, new Date(Date.now() - 86_400_000).toISOString());
  const [outcome] = await database.batch([
    write, eventStatement(database, id, eventId, ownerId, submit ? "submit" : "save_draft", timestamp),
  ]);
  const saved = await findContribution(database, id, ownerId);
  if (outcome.meta.changes !== 1) {
    if (saved && revision === undefined && saved.payload === payload && saved.status === status) return view(saved);
    if (!previous && !saved) throw new ContributionError(429, "CONTRIBUTION_LIMIT", "Try again later. The daily limit is 25 new contributions.");
    throw stale();
  }
  if (!saved) throw missing();
  return view(saved);
}

export async function withdrawContribution(ownerId: string, id: string, revision: number) {
  const database = getD1();
  const row = await findContribution(database, id, ownerId);
  if (!row) throw missing();
  if (row.status === "withdrawn") return view(row);
  if (!canWithdrawContribution(row.status) || (row.kind === "report" && row.status === "published")
    || row.revision !== revision) throw stale();

  const timestamp = new Date().toISOString();
  const eventId = crypto.randomUUID();
  const [outcome] = await database.batch([
    database.prepare(
      `UPDATE resource_contributions SET status = 'withdrawn', feedback = '', revision = revision + 1,
       last_event_id = ?, updated_at = ? WHERE id = ? AND owner_id = ? AND revision = ?`,
    ).bind(eventId, timestamp, id, ownerId, revision),
    eventStatement(database, id, eventId, ownerId, "withdraw", timestamp),
  ]);
  if (outcome.meta.changes !== 1) throw stale();
  const saved = await findContribution(database, id, ownerId);
  if (!saved) throw missing();
  return view(saved);
}

async function readEvents(database: D1Database, id: string, includeEvidence: boolean) {
  const { results } = await database.prepare(
    `SELECT action, status, detail_json AS detail, created_at AS createdAt
     FROM resource_contribution_events WHERE contribution_id = ? ORDER BY rowid DESC LIMIT 50`,
  ).bind(id).all<Omit<ContributionEvent, "evidence" | "feedback" | "reason" | "addsValue"> & { detail: string }>();
  return results.map(({ detail, ...event }): ContributionEvent => {
    const { feedback, evidence, reason, addsValue, pagesVerified } = JSON.parse(detail) as ContributionEvent;
    return { ...event, ...(feedback ? { feedback } : {}), ...(includeEvidence ? { evidence, reason, addsValue, pagesVerified } : {}) };
  });
}

export async function ownerContributionHistory(ownerId: string, id: string): Promise<ContributionEvent[]> {
  const database = getD1();
  // The owner predicate protects histories as well as the record and remains
  // in force if the account is deleted during a read.
  const { results } = await database.prepare(
    `SELECT e.action, e.status, e.detail_json AS detail, e.created_at AS createdAt
     FROM resource_contribution_events e JOIN resource_contributions c ON c.id = e.contribution_id
     WHERE c.id = ? AND c.owner_id = ? ORDER BY e.rowid DESC LIMIT 50`,
  ).bind(id, ownerId).all<{ action: string; status: ContributionStatus; createdAt: string; detail: string }>();
  return results.map(({ detail, ...event }) => ({ ...event, feedback: (JSON.parse(detail) as ContributionEvent).feedback }));
}

export async function listReviewQueue(status: string, offset: number) {
  const database = getD1();
  const allowed = status === "open" || reviewable.has(status as ContributionStatus);
  if (!allowed) throw new ContributionError(422, "INVALID_REVIEW_STATUS", "Choose a review status.");
  const result = await database.prepare(
    `SELECT ${columns} FROM resource_contributions c
     WHERE c.submitted_at IS NOT NULL AND (
       (? = 'open' AND c.status IN ('submitted', 'in_review', 'changes_requested')) OR c.status = ?
     ) ORDER BY c.updated_at DESC, c.id LIMIT 31 OFFSET ?`,
  ).bind(status, status, offset).all<Row>();
  return { items: result.results.slice(0, 30).map(view), hasMore: result.results.length > 30 };
}

export async function reviewContribution(id: string, actorId: string): Promise<ReviewContribution> {
  const database = getD1();
  const row = await findContribution(database, id);
  if (!row || !row.submittedAt || !reviewable.has(row.status)) throw missing();
  const [events, duplicateRow, edition] = await Promise.all([
    readEvents(database, id, true),
    row.sourceKey ? database.prepare(
      `SELECT COUNT(*) AS count FROM resource_contributions WHERE source_key = ? AND id <> ?
       AND status IN ('submitted', 'in_review', 'changes_requested', 'published')`,
    ).bind(row.sourceKey, id).first<{ count: number }>() : null,
    database.prepare("SELECT 1 FROM resource_contribution_editions WHERE contribution_id = ?").bind(id).first(),
  ]);
  return {
    imported: row.consentVersion === "editorial-link-v1",
    ...view(row), events, lastAction: events[0]?.action ?? "", isOwn: row.ownerId === actorId,
    possibleDuplicates: (duplicateRow?.count ?? 0) + Number(row.sourceKey ? isSeededSource(row.sourceKey) : false),
    hasEdition: Boolean(edition),
  };
}

function reviewState(row: Row, decision: ContributionDecision, lastAction: string | undefined): ContributionStatus {
  const inReview = row.status === "in_review";
  switch (decision.action) {
    case "start":
      if (row.status === "submitted") return "in_review";
      break;
    case "request_changes":
      if (inReview && !row.sourceKey?.startsWith("pages:") && row.consentVersion !== "editorial-link-v1") return "changes_requested";
      break;
    case "publish":
      if (inReview && (row.kind === "link" || row.kind === "correction")) return "published";
      break;
    case "decline":
      if (inReview) return "declined";
      break;
    case "resolve":
      if (inReview && (row.kind === "request" || row.kind === "report")) return "resolved";
      break;
    case "hide_resource":
      if (inReview && row.kind === "report") return "published";
      break;
    case "restore_resource":
      if (row.status === "published" && row.kind === "report" && lastAction === "hide_resource") return "resolved";
      break;
    case "withdraw_link":
      if (row.status === "published" && row.kind !== "report") return "withdrawn";
      break;
    case "restore":
      if (row.status === "withdrawn" && lastAction === "withdraw_link") return "published";
  }
  throw stale();
}

export async function decideContribution(actorId: string, decision: ContributionDecision) {
  const database = getD1();
  const row = await findContribution(database, decision.id);
  if (!row || !row.submittedAt || !reviewable.has(row.status)) throw missing();
  if (row.ownerId === actorId) {
    throw new ContributionError(403, "INDEPENDENT_REVIEW_REQUIRED", "Another editor must review your contribution.");
  }
  if (row.revision !== decision.revision) throw stale();
  const lastEvent = await database.prepare("SELECT action FROM resource_contribution_events WHERE id = ?")
    .bind(row.lastEventId).first<{ action: string }>();
  const next = reviewState(row, decision, lastEvent?.action);
  const fields = view(row).fields;
  const timestamp = new Date().toISOString();
  const day = localDate.format(new Date(timestamp));
  const eventId = crypto.randomUUID();
  const targetId = row.resourceId;
  const { action, evidence, feedback, sourceVerified, safetyVerified, reason } = decision;
  const addsValue = Boolean(decision.addsValue && row.ownerId);
  const publishing = action === "publish" || action === "restore" || action === "restore_resource";
  const document = row.sourceKey?.startsWith("pages:");
  if (document && publishing) {
    if (!decision.pagesVerified) throw new ContributionError(422, "CHECK_PAGES", "Inspect every page before approval.");
    await readCopy(row.id);
  }
  const takingDown = action === "withdraw_link" || action === "hide_resource";
  if (publishing && (!sourceVerified || !safetyVerified || (evidence?.length ?? 0) < 12)) {
    throw new ContributionError(422, "REVIEW_EVIDENCE_REQUIRED", "Confirm the source, public access, rights and safety. Record what you checked.");
  }
  if (takingDown && (!reason || (evidence?.length ?? 0) < 12)) {
    throw new ContributionError(422, "TAKEDOWN_REASON_REQUIRED", "Select a reason and record the evidence for withdrawal.");
  }
  if (action !== "start" && (feedback?.length ?? 0) < 4) {
    throw new ContributionError(422, "FEEDBACK_REQUIRED", "Add a short explanation for the contributor.");
  }

  let edition: Publication | null = null;
  if (action === "publish" && targetId) {
    edition = document ? copyPublication(row.id, fields, day) : buildPublication(targetId, fields, day);
    if (edition.kind === "link" && row.consentVersion === "editorial-link-v1") {
      edition.resource.communityReviewed = false;
      edition.resource.editorialImport = true;
    }
    if (edition.kind === "link" && row.sourceKey) await checkDuplicateLink(row.sourceKey, database);
    if (edition.kind === "correction") {
      const current = await getPublishedResource(targetId, database);
      if (!current) throw stale();
      if (!isMaterialChange(current, edition)) throw new ContributionError(422, "NO_RESOURCE_CHANGE", "The resource already has this value.");
    }
  }
  if (action === "hide_resource") {
    if (!targetId || !await getPublishedResource(targetId, database)) throw stale();
    edition = { kind: "hide" };
  }
  if (action === "restore" && row.kind === "link" && row.sourceKey) await checkDuplicateLink(row.sourceKey, database);
  const requiresVisibleTarget = (row.kind === "correction" && (action === "publish" || action === "restore")) || action === "hide_resource";
  const conditions: string[] = [];
  const bindings: unknown[] = [];
  if (document && publishing) {
    conditions.push("EXISTS (SELECT 1 FROM library_documents d WHERE d.id=c.id AND d.state='ready')");
  }
  if (requiresVisibleTarget) {
    conditions.push(`(? OR EXISTS (SELECT 1 FROM resource_contributions base
      WHERE base.resource_id = c.resource_id AND base.kind = 'link' AND base.status = 'published'))`);
    bindings.push(targetId && getResource(targetId) ? 1 : 0);
    conditions.push(`NOT EXISTS (SELECT 1 FROM resource_contribution_editions e JOIN resource_contributions a ON a.id = e.contribution_id
      WHERE e.resource_id = c.resource_id AND a.status = 'published' AND a.kind = 'report')`);
  }
  if (edition?.kind === "correction") {
    conditions.push(`(? IS NOT (SELECT json_extract(e.public_json, '$.value')
      FROM resource_contribution_editions e JOIN resource_contributions a ON a.id = e.contribution_id
      WHERE e.resource_id = c.resource_id AND a.kind = 'correction' AND a.status = 'published'
        AND json_extract(e.public_json, '$.field') = ? ORDER BY e.rowid DESC LIMIT 1))`);
    bindings.push(edition.value, edition.field);
  }

  const statements = [database.prepare(
    `UPDATE resource_contributions AS c SET status = ?, feedback = ?, updated_at = ?, last_event_id = ?, revision = revision + 1
     WHERE c.id = ? AND c.revision = ? ${conditions.map((condition) => `AND ${condition}`).join(" ")}`,
  ).bind(next, feedback ?? row.feedback, timestamp, eventId, row.id, row.revision, ...bindings),
  eventStatement(database, row.id, eventId, actorId, action, timestamp, { feedback, evidence, reason, addsValue, pagesVerified: Boolean(document && publishing && decision.pagesVerified) })];

  if (edition) {
    // Persist the public metadata separately from every private submission.
    publicationSchema.parse(edition);
    statements.push(database.prepare(
      `INSERT INTO resource_contribution_editions (contribution_id, resource_id, public_json, published_at)
       SELECT c.id, c.resource_id, ?, ? FROM resource_contributions c WHERE c.id = ? AND c.last_event_id = ?`,
    ).bind(JSON.stringify(edition), timestamp, row.id, eventId));
  }

  if (action === "publish" && addsValue) {
    const amount = row.kind === "link" ? 10 : 3;
    const cap = pointsCap();
    const alreadyPublished = row.kind === "link"
      ? `SELECT 1 FROM resource_contributions prior
         JOIN resource_contribution_editions prior_edition ON prior_edition.contribution_id = prior.id
         WHERE prior.id <> c.id AND prior.kind = 'link' AND prior.source_key = c.source_key`
      : `SELECT 1 FROM resource_contribution_editions prior_edition
         JOIN resource_contribution_editions current_edition ON current_edition.contribution_id = c.id
         WHERE prior_edition.contribution_id <> c.id AND prior_edition.resource_id = c.resource_id
           AND json_extract(prior_edition.public_json, '$.field') = json_extract(current_edition.public_json, '$.field')
           AND json_extract(prior_edition.public_json, '$.value') = json_extract(current_edition.public_json, '$.value')`;
    if (cap >= amount) statements.push(database.prepare(
      `INSERT INTO resource_contribution_ledger (id, contribution_id, owner_id, points, reason, day, created_at)
       SELECT ?, c.id, c.owner_id, ?, ?, ?, ? FROM resource_contributions c
       WHERE c.id = ? AND c.last_event_id = ? AND c.owner_id IS NOT NULL
       AND NOT EXISTS (${alreadyPublished})
       AND COALESCE((SELECT SUM(points) FROM resource_contribution_ledger
         WHERE owner_id = c.owner_id AND day = ? AND points > 0), 0) + ? <= ?
       ON CONFLICT(id) DO NOTHING`,
    ).bind(`award:${row.id}`, amount, document ? "Reviewed study PDF" : row.kind === "link" ? "Verified library gap" : "Published material correction",
      day, timestamp, row.id, eventId, day, amount, cap));
  }

  const reverse = takingDown && reason && ["copyright", "privacy", "assessment", "duplicate", "fraud"].includes(reason);
  if (reverse) {
    statements.push(database.prepare(
      `INSERT INTO resource_contribution_ledger (id, contribution_id, owner_id, points, reason, day, created_at)
       SELECT 'reverse:' || award.contribution_id, award.contribution_id, award.owner_id, -award.points, ?, ?, ?
       FROM resource_contribution_ledger award JOIN resource_contributions original ON original.id = award.contribution_id
       JOIN resource_contributions decision ON decision.id = ? AND decision.last_event_id = ?
       WHERE award.points > 0 AND (${action === "hide_resource"
         ? "original.resource_id = decision.resource_id AND original.kind = 'link'"
         : "original.id = decision.id"})
       ON CONFLICT(id) DO NOTHING`,
    ).bind(`Reversed after verified ${reason} issue`, day, timestamp, row.id, eventId));
  }

  try {
    const [outcome] = await database.batch(statements);
    if (outcome.meta.changes !== 1) throw stale();
  } catch (error) {
    if (isUniqueConflict(error)) throw duplicate();
    throw error;
  }
  return reviewContribution(row.id, actorId);
}
