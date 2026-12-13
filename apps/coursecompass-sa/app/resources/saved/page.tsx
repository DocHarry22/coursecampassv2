import type { Metadata } from "next";
import Link from "next/link";
import { requireAppUser } from "@/lib/server-auth";
import { packHref, studyPacks } from "@/lib/resources/packs";
import { listPackProgress, listResourceBookmarks } from "@/lib/resources/bookmarks";
import { getPublishedResources } from "@/lib/resources/published";
import { ResourceBookmarkButton } from "../ResourceBookmarkButton";
import "../resources.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Saved resources", robots: { index: false, follow: false } };

export default async function SavedResourcesPage() {
  const account = await requireAppUser("/resources/saved");
  const progress = await listPackProgress(account.id).catch(() => null);
  const saved = await Promise.all([listResourceBookmarks(account.id), getPublishedResources()]).catch(() => null);
  const bookmarks = saved?.[0] ?? null;
  const resourcesById = new Map(saved?.[1].map((resource) => [resource.id, resource]));

  return <section className="section-shell resource-shell resource-saved">
    <Link className="data-guide-link" href="/resources">Resource library</Link>
    <h1>Saved resources</h1>
    {progress === null && <p role="status">Progress could not load. <Link prefetch={false} href="/resources/saved">Try again</Link></p>}
    {progress?.length ? <p>Removing a saved resource also clears its pack progress in all languages.</p> : null}
    {bookmarks === null ? <p role="status">Saved resources are temporarily unavailable. Refresh this page to try again.</p> : null}
    {bookmarks?.length === 0 ? <p>Save a paper, guide or prospectus from its resource page to find it here.</p> : null}
    {bookmarks?.length ? <ul className="resource-asset-list resource-saved-list">{bookmarks.map(({ resourceId }) => {
      const resource = resourcesById.get(resourceId);
      return <li key={resourceId}>
        <div><h2>{resource ? <Link href={`/resources/${resource.id}`}>{resource.title}</Link> : "Resource no longer listed"}</h2>
          {resource ? <p>{resource.publisher} · {resource.type}</p> : null}
          {resource && studyPacks(resource).map(({ selection, steps }) => {
            const entry = progress?.find(row => row.resourceId === resourceId && row.language === selection.language);
            return entry && <p key={selection.language}><a className="data-guide-link" href={packHref(selection)}>
              Resume study pack · {selection.language} · {steps.filter(s => entry.completed.includes(s.id)).length} of {steps.length} complete</a></p>;
          })}</div>
        <ResourceBookmarkButton resourceId={resourceId} initialSaved hasPack={progress?.some(p => p.resourceId === resourceId)} />
      </li>;
    })}</ul> : null}
    <Link className="button button-primary" href="/resources">Browse resources</Link>
  </section>;
}
