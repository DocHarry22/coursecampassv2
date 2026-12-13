import { getD1 } from "@/db/runtime";
import { resourceCollections, type Resource } from "./catalogue";
import { examGaps } from "./study";
import { sourceHealth } from "./health";
import { getPublishedResources } from "./published";

function breakdown(items: Resource[], values: (item: Resource) => string[]) {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const value of new Set(values(item))) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b, "en-ZA", { numeric: true }));
}

const directories = new Set([
  "dbe-rainbow-workbooks", "dbe-rainbow-workbooks-2026-t1-2", "dbe-rainbow-workbooks-2026-t3-4",
  "dbe-2024-diagnostic-test-items", "dbe-national-assessment-material", "nwu-faculty-yearbooks",
  "dhet-public-tvet-directory", "siyavula-open-textbooks", "dbe-mind-the-gap", "nwu-external-bursaries-2027",
  "ufs-bursary-directory", "ufh-2027-study-guides", "dbe-caps-policies", "coursecompass-source-register",
]);

export function resourceCoverage(items: Resource[]) {
  const sets = items.filter((item) => item.type === "Past paper set");
  const incomplete = sets.filter(({ assets }) => !assets?.some(({ title }) => /question paper/i.test(title))
    || !assets.some(({ title }) => /memo|marking/i.test(title)));
  const directoryCount = items.filter((item) => directories.has(item.id) || item.type === "Past paper collection").length;
  return {
    total: items.length, directories: directoryCount, assets: items.reduce((n, item) => n + (item.assets?.length ?? 0), 0),
    examGaps: examGaps(items),
    pairs: sets.length - incomplete.length, incomplete: incomplete.map(({ id, title }) => ({ id, title })),
    breakdowns: {
      Collection: breakdown(items, (item) => [resourceCollections[item.collection]]),
      Province: breakdown(items, (item) => item.provinces ?? []),
      Institution: breakdown(items, (item) => item.institution ? [item.institution] : []),
      Level: breakdown(items, (item) => item.levels ?? []),
      Subject: breakdown(items, (item) => item.subject ? [item.subject] : []),
      Language: breakdown(items, (item) => item.languages ?? []),
    },
  };
}

export async function operationsReport() {
  const db = getD1();
  const month = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const [items, pending, demand, moderation] = await Promise.all([
    getPublishedResources(db),
    db.prepare(`SELECT count(*) AS total, min(submitted_at) AS oldest FROM resource_contributions
      WHERE status IN ('submitted', 'in_review')`).first<{ total: number; oldest: string | null }>(),
    db.prepare(`SELECT topic, SUM(count) AS hits FROM library_demand WHERE day >= ?
      GROUP BY topic ORDER BY hits DESC, topic LIMIT 10`).bind(month).all<{ topic: string; hits: number }>(),
    db.prepare(`SELECT AVG((julianday(first_review) - julianday(first_submit)) * 24) AS hours FROM
      (SELECT contribution_id, MIN(CASE WHEN action IN ('submit','import') THEN created_at END) AS first_submit,
       MIN(CASE WHEN action='start' THEN created_at END) AS first_review
       FROM resource_contribution_events GROUP BY contribution_id) WHERE first_review >= ?`).bind(month).first<{ hours: number | null }>(),
  ]);
  return {
    coverage: resourceCoverage(items), pending, demand: demand.results, hours: moderation?.hours ?? null,
    health: await sourceHealth(items),
  };
}
