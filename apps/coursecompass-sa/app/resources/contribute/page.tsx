import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { chatGPTSignInPath, getChatGPTUser } from "@/app/chatgpt-auth";
import { requireAppUser } from "@/lib/server-auth";
import { resourceIdSchema } from "@/lib/resources/catalogue";
import { contributionIdSchema, contributionKindSchema, isEditableContribution } from "@/lib/resources/contribution-fields";
import { ownerContribution, resourceContributionsEnabled } from "@/lib/resources/contributions";
import { getPublishedResource } from "@/lib/resources/published";
import { uploadsEnabled } from "@/lib/resources/documents";
import { ContributionForm } from "./ContributionForm";
import "../resources.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Contribute a resource", robots: { index: false, follow: false } };

export default async function ContributePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const draft = contributionIdSchema.safeParse(query.draft);
  const kind = contributionKindSchema.safeParse(query.kind);
  const resource = resourceIdSchema.safeParse(query.resource);
  const path = new URLSearchParams();
  if (draft.success) path.set("draft", draft.data);
  if (kind.success) path.set("kind", kind.data);
  if (resource.success) path.set("resource", resource.data);
  const returnTo = `/resources/contribute${path.size ? `?${path}` : ""}`;

  const identity = await getChatGPTUser();
  const owner = identity ? await requireAppUser(returnTo) : null;
  const existing = owner && draft.success ? await ownerContribution(owner.id, draft.data) : null;
  if (owner && draft.success && (!existing || !isEditableContribution(existing.status))) notFound();

  const targetId = existing?.fields.resourceId || (resource.success ? resource.data : "");
  const target = targetId && owner ? await getPublishedResource(targetId) : undefined;
  const enabled = resourceContributionsEnabled();

  return <section className="section-shell resource-shell resource-contribution-page">
    <nav className="resource-actions" aria-label="Resource contributions">
      <Link prefetch={false} className="data-guide-link" href="/resources">Resource library</Link>
      <Link prefetch={false} className="data-guide-link" href="/resources/contributions">My contributions</Link>
    </nav>
    <h1>{existing ? "Edit contribution" : "Contribute to the library"}</h1>
    <p>Suggest an official link, correct a resource, request a missing item or report a problem.</p>
    <p id="contribution-pilot">The pilot accepts contributions from account holders aged 18 and over. Your identity and reviewer feedback stay private. A parent, teacher or other trusted adult can help younger learners send a resource.</p>
    {enabled && !existing && uploadsEnabled() ? <aside className="resource-detail-panel">
      <h2>Share your own study material</h2>
      <p>Choose a PDF of up to 8 pages. Preview a greyscale copy before sending it for review. Your original stays on your device.</p>
      <Link className="button button-primary" prefetch={false} href="/resources/contribute/pdf">Share a study PDF</Link>
    </aside> : null}
    {existing?.feedback ? <p className="resource-funding-note"><strong>Reviewer feedback</strong> {existing.feedback}</p> : null}
    {!enabled ? <p role="status">New contributions are temporarily paused.</p>
      : owner ? <ContributionForm initialKind={existing?.fields.kind ?? (kind.success ? kind.data : "link")} initial={existing ?? undefined} target={target ? { id: target.id, title: target.title } : undefined} />
      : <a className="button button-primary" href={chatGPTSignInPath(returnTo)} target="_top">Sign in to contribute</a>}
  </section>;
}
