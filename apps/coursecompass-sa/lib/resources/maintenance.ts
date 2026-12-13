import { env } from "cloudflare:workers";
import { getD1 } from "@/db/runtime";
import { cleanupCopies, uploadsEnabled } from "./documents";
import { checkPublisher, sourceHealth } from "./health";
import { getPublishedResources } from "./published";

export async function libraryOverview() {
  const report = await sourceHealth(await getPublishedResources());
  const totals = await getD1().prepare(
    "SELECT count(*) AS attempts, max(started_at) AS latest FROM library_source_checks",
  ).first();
  return {
    storageEnabled: uploadsEnabled(), links: report.length, totals,
    due: report.filter(r => r.automatic && r.overdue).length,
    untested: report.filter(r => r.status === "untested").length,
    needsReview: report.filter(r => r.needsReview).length,
    reviewUrl: "/admin/resource-library",
  };
}

// Exercise the private binding with constant synthetic bytes. This prefix
// is never reachable through a resource route or shared with a contributor.
async function verifyStorage() {
  const bucket = env.BUCKET;
  if (!bucket) return false;
  const key = "library/diagnostics/binding-check";
  const expected = "CourseCompass storage probe";
  try {
    await bucket.put(key, new TextEncoder().encode(expected));
    const found = await bucket.get(key);
    return !!found && new TextDecoder().decode(await found.arrayBuffer()) === expected;
  } finally {
    await bucket.delete(key);
  }
}

export async function runLibraryMaintenance(actorId: string, fetcher = fetch) {
  const report = await sourceHealth(await getPublishedResources());
  const hosts = new Set<string>();
  const checks = [];
  for (const entry of report.sort((a,b)=>Number(b.overdue)-Number(a.overdue) || a.due.localeCompare(b.due))) {
    if (!entry.automatic || !(entry.overdue || entry.status === "untested") || hosts.has(entry.host)) continue;
    hosts.add(entry.host);
    checks.push(checkPublisher(actorId,entry.url,fetcher).then(result=>({host:entry.host, status:result.status})));
    if (checks.length === 4) break;
  }
  const results = await Promise.allSettled(checks);
  const removed = await cleanupCopies();
  const storageVerified = await verifyStorage();
  return { results: results.map(r=>r.status === "fulfilled" ? r.value : {status:"deferred"}),
    removed, storageVerified, overview: await libraryOverview() };
}
