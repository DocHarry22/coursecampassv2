import { getD1 } from "@/db/runtime";
import { getResource, resources, type Resource } from "./catalogue";
import { applyResourceCorrection, publicationSchema } from "./contribution-content";

async function readEditions(database: D1Database, id?: string) {
  const query = database.prepare(
    `SELECT e.resource_id AS resourceId, e.public_json AS publicJson
     FROM resource_contribution_editions e
     JOIN resource_contributions c ON c.id = e.contribution_id
     WHERE c.status = 'published' ${id ? "AND e.resource_id = ?" : ""}
     ORDER BY e.rowid`,
  );
  const { results } = await (id ? query.bind(id) : query).all<{ resourceId: string; publicJson: string }>();
  return results;
}

function applyEditions(base: Resource[], rows: Awaited<ReturnType<typeof readEditions>>) {
  const catalogue = new Map(base.map((resource) => [resource.id, resource]));
  const hidden = new Set<string>();
  for (const { resourceId, publicJson } of rows) {
    const result = publicationSchema.safeParse(JSON.parse(publicJson));
    if (!result.success) continue;
    const edition = result.data;
    if (edition.kind === "link" && edition.resource.id === resourceId) {
      catalogue.set(resourceId, edition.resource);
    } else if (edition.kind === "hide") {
      hidden.add(resourceId);
    } else if (edition.kind === "correction") {
      const resource = catalogue.get(resourceId);
      if (resource) catalogue.set(resourceId, applyResourceCorrection(resource, edition));
    }
  }
  for (const id of hidden) catalogue.delete(id);
  return catalogue;
}

export async function getPublishedResources(database = getD1()): Promise<Resource[]> {
  return [...applyEditions(resources, await readEditions(database)).values()];
}

export async function getPublishedResource(id: string, database = getD1()): Promise<Resource | undefined> {
  const seed = getResource(id);
  return applyEditions(seed ? [seed] : [], await readEditions(database, id)).get(id);
}
