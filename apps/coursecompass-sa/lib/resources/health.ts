import { getD1 } from "@/db/runtime";
import { resources, type Resource } from "./catalogue";
import { ContributionError } from "./contribution-content";
import { getPublishedResources } from "./published";

const day = 86_400_000;
export const checkPolicy = { retryHours: 1, hostDelaySeconds: 5, timeoutMs: 7000, issueRetryDays: 1 };
export const cadence = { funding: 3, prospectuses: 14, other: 45, archive: 120 };
export const stateNames = {
  checking: "Checking", ok: "Reachable", changed: "Content changed", moved: "Redirected",
  sign_in: "Sign-in required", blocked: "Access blocked", gone: "Link missing",
  transient: "Retry later", unexpected: "Unexpected format", untested: "Awaiting check",
  manual: "Manual check", verified_manual: "Manually verified",
};
type State = keyof typeof stateNames;
type Observation = { status: State; code: number | null; fingerprint: string | null };
type Check = Observation & {
  id: string; url: string; baseline: string | null; started: string; retryAt: string; reviewedAt: string | null;
};

export function digest(value: Uint8Array<ArrayBuffer> | string) {
  const data = typeof value === "string" ? new TextEncoder().encode(value) : value;
  return crypto.subtle.digest("SHA-256", data)
    .then((hash) => Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join(""));
}

function links(item: Resource) {
  const targets = new Map<string, { label: string; pdf: boolean }>();
  if (item.sourceUrl.startsWith("https://")) targets.set(item.sourceUrl, { label: item.title, pdf: false });
  if (item.reviewEvidenceUrl) targets.set(item.reviewEvidenceUrl, { label: item.title + " · Correction evidence", pdf: false });
  for (const asset of item.assets ?? []) {
    const label = item.title + " · " + asset.title;
    targets.set(asset.url, { label, pdf: true });
    if (asset.downloadUrl && asset.downloadUrl !== asset.url) {
      targets.set(asset.downloadUrl, { label: label + " · Download", pdf: true });
    }
  }
  return targets;
}

// Only exact URLs reviewed in the shipped manifest may trigger an outbound request.
const approved = new Map(resources.filter((item) => item.access !== "institution").flatMap((item) => [...links(item)]));
export const publisherHosts = [...new Set(resources.flatMap((item) => [...links(item).keys()].map((url) => new URL(url).hostname)))].sort();

export function monitorTargets(items: Resource[]) {
  const targets = new Map<string, {
    url: string; host: string; label: string; days: number; owner: string; checkedOn: string; resourceId: string;
  }>();
  for (const item of items) {
    const days = item.archived ? cadence.archive : item.collection === "funding" ? cadence.funding
      : item.collection === "prospectuses" ? cadence.prospectuses : cadence.other;
    for (const [url, { label }] of links(item)) {
      const previous = targets.get(url);
      if (previous && previous.days <= days) continue;
      targets.set(url, {
        url, label, days, host: new URL(url).hostname, resourceId: item.id, checkedOn: item.checkedOn,
        owner: item.collection === "funding" ? "Funding editor" : item.collection === "past-papers" ? "Exams editor" : "Library editor",
      });
    }
  }
  return [...targets.values()];
}

function httpState(response: Response, url: string): State {
  const status = response.status;
  if (status >= 300 && status < 400) {
    const location = response.headers.get("location");
    if (!location || !URL.canParse(location, url)) return "blocked";
    const target = new URL(location, url);
    if (target.protocol !== "https:" || target.username || target.password || target.origin !== new URL(url).origin) return "blocked";
    return /sign[-_]?in|login|authenticate/i.test(target.pathname) ? "sign_in" : "moved";
  }
  if (status === 401) return "sign_in";
  if (status === 404 || status === 410) return "gone";
  if (status === 408 || status === 429 || status >= 500) return "transient";
  return response.ok ? "ok" : "blocked";
}

async function sample(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return new Uint8Array();
  const buffer = new Uint8Array(96 * 1024);
  let used = 0;
  try {
    while (used < buffer.length) {
      const { value, done } = await reader.read();
      if (done) break;
      const bytes = value.subarray(0, buffer.length - used);
      buffer.set(bytes, used);
      used += bytes.length;
    }
  } finally {
    await reader.cancel();
  }
  return buffer.slice(0, used);
}

export async function observeSource(url: string, baseline: string | null, fetcher = fetch): Promise<Observation> {
  const source = approved.get(url);
  if (!source) throw new ContributionError(422, "MANUAL_ONLY", "Review this publisher link manually.");
  try {
    const response = await fetcher(url, {
      redirect: "manual", signal: AbortSignal.timeout(checkPolicy.timeoutMs),
      headers: { Accept: source.pdf ? "application/pdf" : "text/html,application/pdf" },
    });
    const status = httpState(response, url);
    const code = response.status;
    if (status !== "ok") {
      await response.body?.cancel();
      return { status, code, fingerprint: null };
    }
    const bytes = await sample(response);
    const text = new TextDecoder().decode(bytes);
    const pdf = text.startsWith("%PDF-");
    if (!pdf && /<input\b[^>]*type=["']?password/i.test(text)) return { status: "sign_in", code, fingerprint: null };
    if (!bytes.length || (!pdf && (source.pdf || !response.headers.get("content-type")?.includes("text/html")))) {
      return { status: "unexpected", code, fingerprint: null };
    }
    const fingerprint = pdf ? await digest(bytes) : await digest(text
      .replace(/<(script|style|nav|header|footer)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
    return { status: baseline && baseline !== fingerprint ? "changed" : "ok", code, fingerprint };
  } catch {
    return { status: "transient", code: null, fingerprint: null };
  }
}

async function latestChecks(database: D1Database) {
  const { results } = await database.prepare(
    `SELECT id, url, status, http_code AS code, fingerprint, baseline, started_at AS started,
     retry_at AS retryAt, reviewed_at AS reviewedAt FROM library_source_checks
     WHERE rowid IN (SELECT MAX(rowid) FROM library_source_checks GROUP BY url)`,
  ).all<Check>();
  return new Map(results.map((entry) => [entry.url, entry]));
}

export async function sourceHealth(items: Resource[], now = new Date(), database = getD1()) {
  const latest = await latestChecks(database);
  return monitorTargets(items).map((target) => {
    const check = latest.get(target.url);
    const automatic = approved.has(target.url);
    const due = check?.retryAt ?? new Date(Date.parse(target.checkedOn) + target.days * day).toISOString();
    const status: State = !automatic ? (check?.status === "verified_manual" ? "verified_manual" : "manual") : check?.status === "checking" && due <= now.toISOString()
      ? "transient" : check?.status ?? "untested";
    return {
      ...target, automatic, status, due, overdue: due <= now.toISOString(),
      lastCheck: check?.started, code: check?.code, id: check?.id, reviewedAt: check?.reviewedAt,
      needsReview: !["ok", "checking", "untested", "manual", "verified_manual"].includes(status) || (!automatic && due <= now.toISOString()),
    };
  }).sort((a, b) => Number(b.needsReview) - Number(a.needsReview) || a.due.localeCompare(b.due));
}

export async function checkPublisher(actorId: string, url: string, fetcher = fetch, now = new Date()) {
  const db = getD1();
  const item = monitorTargets(await getPublishedResources(db)).find((target) => target.url === url);
  if (!item || !approved.has(url)) throw new ContributionError(422, "MANUAL_ONLY", "Choose an approved, published source.");
  const id = crypto.randomUUID();
  const started = now.toISOString();
  const lock = await db.prepare(
    `INSERT INTO library_source_checks (id,url,host,status,started_at,retry_at,actor_id,baseline)
     SELECT ?, ?, ?, 'checking', ?, ?, ?, (SELECT baseline FROM library_source_checks WHERE url = ? ORDER BY rowid DESC LIMIT 1)
     WHERE NOT EXISTS (SELECT 1 FROM library_source_checks WHERE host = ? AND
       (started_at > ? OR (status = 'checking' AND retry_at > ?) OR (http_code = 429 AND retry_at > ?)))
       AND NOT EXISTS (SELECT 1 FROM library_source_checks WHERE url = ? AND retry_at > ? AND
         rowid = (SELECT MAX(rowid) FROM library_source_checks WHERE url = ?))`,
  ).bind(id, url, item.host, started, new Date(+now + 30000).toISOString(), actorId, url,
    item.host, new Date(+now - checkPolicy.hostDelaySeconds * 1000).toISOString(), started, started, url, started, url).run();
  if (!lock.meta.changes) throw new ContributionError(429, "CHECK_COOLDOWN", "This publisher is cooling down or the check is already current.");
  const claim = await db.prepare("SELECT baseline FROM library_source_checks WHERE id = ?").bind(id).first<{ baseline: string | null }>();
  const result = await observeSource(url, claim?.baseline ?? null, fetcher);
  const interval = result.status === "transient" ? checkPolicy.retryHours / 24 : result.status === "ok" ? item.days : checkPolicy.issueRetryDays;
  const retryAt = new Date(+now + interval * day).toISOString();
  await db.prepare(
    `UPDATE library_source_checks SET status = ?, http_code = ?, fingerprint = ?,
     baseline = COALESCE(baseline, ?), retry_at = ? WHERE id = ? AND status = 'checking'`,
  ).bind(result.status, result.code, result.fingerprint, result.fingerprint, retryAt, id).run();
  return { status: result.status, code: result.code, retryAt };
}

export async function acceptSourceChange(actorId: string, id: string, note: string) {
  const saved = await getD1().prepare(
    `UPDATE library_source_checks AS c SET baseline = fingerprint, reviewed_at = ?, reviewer_id = ?,
     review_note = ?, status = 'ok' WHERE id = ? AND status = 'changed' AND fingerprint IS NOT NULL
     AND c.rowid = (SELECT MAX(rowid) FROM library_source_checks WHERE url = c.url)`,
  ).bind(new Date().toISOString(), actorId, note, id).run();
  if (!saved.meta.changes) throw new ContributionError(409, "REVIEW_STALE", "Refresh the source list before reviewing this change.");
}

export async function recordManualCheck(actorId: string, url: string, note: string, previous?: string) {
  const db = getD1();
  const target = monitorTargets(await getPublishedResources(db)).find((item) => item.url === url);
  if (!target || approved.has(url)) throw new ContributionError(422, "MANUAL_SOURCE_REQUIRED", "Choose a source marked for manual review.");
  const now = new Date();
  const retryAt = new Date(+now + target.days * day).toISOString();
  const saved = await db.prepare(
    `INSERT INTO library_source_checks (id,url,host,status,started_at,retry_at,actor_id,reviewed_at,reviewer_id,review_note)
      SELECT ?, ?, ?, 'verified_manual', ?, ?, ?, ?, ?, ?
      WHERE (SELECT id FROM library_source_checks WHERE url = ? ORDER BY rowid DESC LIMIT 1) IS ?`,
  ).bind(crypto.randomUUID(), url, target.host, now.toISOString(), retryAt, actorId, now.toISOString(), actorId,
    note, url, previous ?? null).run();
  if (!saved.meta.changes) throw new ContributionError(409, "REVIEW_STALE", "Refresh to see the latest review.");
}
