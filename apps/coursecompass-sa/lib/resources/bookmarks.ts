import { getD1 } from "@/db/runtime";

export interface ResourceBookmark {
  resourceId: string;
  createdAt: string;
}

export async function listResourceBookmarks(ownerId: string, database = getD1()) {
  const rows = await database.prepare(
    `SELECT resource_id AS resourceId, created_at AS createdAt
     FROM resource_bookmarks WHERE owner_id = ? ORDER BY created_at DESC, resource_id`,
  ).bind(ownerId).all<ResourceBookmark>();
  return rows.results;
}
export type PackProgress = { resourceId: string; language: string; completed: string[]; updatedAt: string };

export async function listPackProgress(ownerId: string, resourceId?: string, database = getD1()): Promise<PackProgress[]> {
  const query = database.prepare(
    `SELECT resource_id AS resourceId, language, completed_json AS completed, updated_at AS updatedAt
     FROM library_pack_progress WHERE owner_id = ? ${resourceId ? "AND resource_id = ?" : ""}
     ORDER BY updated_at DESC`,
  );
  const { results } = await (resourceId ? query.bind(ownerId, resourceId) : query.bind(ownerId))
    .all<Omit<PackProgress, "completed"> & { completed: string }>();
  return results.map(row => ({ ...row, completed: JSON.parse(row.completed) }));
}

export async function savePackProgress(owner: string, id: string, language: string, completed: string[]) {
  const now = new Date().toISOString();
  const db = getD1();
  await db.batch([
    db.prepare(`INSERT INTO resource_bookmarks (owner_id, resource_id, created_at) VALUES (?, ?, ?)
      ON CONFLICT (owner_id, resource_id) DO NOTHING`).bind(owner, id, now),
    db.prepare(`INSERT INTO library_pack_progress (owner_id, resource_id, language, completed_json, updated_at)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT (owner_id, resource_id, language) DO UPDATE SET
      completed_json = excluded.completed_json, updated_at = excluded.updated_at`)
      .bind(owner, id, language, JSON.stringify(completed), now),
  ]);
}
