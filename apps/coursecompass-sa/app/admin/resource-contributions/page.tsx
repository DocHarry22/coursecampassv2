import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAppUser } from "@/lib/server-auth";
import { resourceCollections } from "@/lib/resources/catalogue";
import { canPublishContributions, canReviewContributions } from "@/lib/resources/contribution-access";
import {
  contributionIdSchema, contributionKinds, contributionStates, correctionFields, linkFormats, reportReasons,
  type EditorAction, type ReviewContribution,
} from "@/lib/resources/contribution-fields";
import { listReviewQueue, reviewContribution } from "@/lib/resources/contributions";
import { getPublishedResource } from "@/lib/resources/published";
import { ContributionError } from "@/lib/resources/contribution-content";
import { ReviewDecisionForm } from "./ReviewDecisionForm";
import "../../resources/resources.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Resource contribution review", robots: { index: false, follow: false } };

const timestamp = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Johannesburg" });
const reviewFilters = {
  open: "Open queue",
  submitted: "Submitted",
  in_review: "Under review",
  changes_requested: "Changes requested",
  published: "Published actions",
  declined: "Declined",
  withdrawn: "Withdrawn",
  resolved: "Resolved",
};

function availableActions(record: ReviewContribution, canPublish: boolean): EditorAction[] {
  if (record.isOwn) return [];
  const kind = record.fields.kind;
  if (record.status === "submitted") return ["start"];
  if (record.status === "in_review") {
    const editorial: EditorAction[] = record.imported || record.document ? ["decline"] : ["request_changes", "decline"];
    if (kind === "link" || kind === "correction") {
      return canPublish ? ["publish", ...editorial] : editorial;
    }
    return kind === "report" && canPublish ? ["resolve", "hide_resource", ...editorial] : ["resolve", ...editorial];
  }
  if (canPublish && record.status === "published") return [kind === "report" ? "restore_resource" : "withdraw_link"];
  if (canPublish && record.status === "withdrawn" && record.lastAction === "withdraw_link" && record.hasEdition) return ["restore"];
  return [];
}

const base = "/admin/resource-contributions";

async function ReviewDetail({ detail, mayPublish }: { detail: ReviewContribution; mayPublish: boolean }) {
  const fields = detail.fields;
  const resource = detail.resourceId ? await getPublishedResource(detail.resourceId) : undefined;
  const actions = availableActions(detail, mayPublish);
  const information = [
    ["Collection", fields.collection && resourceCollections[fields.collection]],
    ["Resource type", fields.type],
    ["Publisher", fields.publisher],
    ["Access", fields.format && linkFormats[fields.format]],
    ["Institution", fields.institution],
    ["Grade or level", fields.level],
    ["Subject or module", fields.subject],
    ["Edition year", fields.year],
    ["Exam sitting", fields.session],
    ["Language", fields.language],
    ["Field to correct", fields.field && correctionFields[fields.field]],
    ["Proposed value", fields.value],
    ["Report reason", fields.reason && reportReasons[fields.reason]],
  ].filter(([, value]) => Boolean(value));

  return <div className="resource-contribution-columns">
    <section className="resource-detail-panel resource-review-detail">
      <div className="resource-contribution-heading">
        <h2>{fields.title || resource?.title || contributionKinds[fields.kind]}</h2>
        <span className="resource-contribution-status">{detail.status === "published" && fields.kind === "report" ? "Resource withdrawn" : contributionStates[detail.status]}</span>
      </div>
      {detail.document && (["submitted","in_review","published"].includes(detail.status) || detail.lastAction === "withdraw_link") ? <>
        <p>Community PDF · Page conversion complete. Check every page for quality, ownership, personal information and active assessments. Decline if any page is unclear or inappropriate.</p>
        <a className="button button-secondary" href={"/api/admin/resource-library/copy?id=" + detail.id} target="_blank" rel="noreferrer">Inspect private copy</a>
      </> : null}
      {detail.imported ? <p>Editorial import · Publisher link only · Ineligible for points</p> : null}
      {fields.summary ? <p>{fields.summary}</p> : null}
      <dl className="resource-review-fields">{information.map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {fields.message ? <><h3>Contributor notes</h3><p className="resource-review-note">{fields.message}</p></> : null}
      {fields.sourceUrl ? <>
        <p className="resource-review-url">{fields.sourceUrl}</p>
        <a className="button button-secondary" href={fields.sourceUrl} rel="noreferrer noopener nofollow" target="_blank">Open submitted source</a>
      </> : null}
      {detail.possibleDuplicates ? <p role="status">{detail.possibleDuplicates} other records use this source. Verify whether this item adds new coverage.</p> : null}
      {resource ? <p><a href={`/resources/${resource.id}`} target="_blank" rel="noreferrer">Open current catalogue entry</a></p> : null}
      {(fields.collection === "funding" || resource?.collection === "funding") ? <p>Funding eligibility and dates go through <Link prefetch={false} href="/admin/funding">funding source review</Link>.</p> : null}
      <h3>Review history</h3>
      <ul className="resource-event-list">{detail.events.map((event, index) => <li key={`${event.createdAt}-${index}`}>
        <strong>{event.action === "hide_resource" ? "Resource withdrawn" : event.action === "restore_resource" ? "Resource restored" : contributionStates[event.status]}</strong>
        <time dateTime={event.createdAt}>{timestamp.format(new Date(event.createdAt))}</time>
        {event.reason ? <p>{reportReasons[event.reason]}</p> : null}
        {event.feedback ? <p>{event.feedback}</p> : null}
        {event.evidence ? <p className="resource-review-note">{event.evidence}</p> : null}
        {event.pagesVerified ? <p>All pages inspected</p> : null}
        {event.addsValue ? <p>Verified contribution value</p> : null}
      </li>)}</ul>
    </section>
    <aside className="resource-detail-panel">
      <h2>Decision</h2>
      {actions.length ? <ReviewDecisionForm documentCopy={detail.document} imported={detail.imported} id={detail.id} revision={detail.revision} permitted={actions}
        kind={fields.kind} reason={fields.reason} />
        : <p>{detail.isOwn ? "Another editor must review this contribution." : "There is no available action for your role at this status."}</p>}
    </aside>
  </div>;
}

export default async function ResourceReviewPage({ searchParams }: { searchParams: Promise<{ id?: string; page?: string; status?: string }> }) {
  const query = await searchParams;
  const id = contributionIdSchema.safeParse(query.id);
  const actor = await requireAppUser(id.success ? `${base}?id=${id.data}` : base);
  if (!canReviewContributions(actor)) return <section className="section-shell resource-contribution-page">
    <h1>Resource review requires editorial access</h1>
    <Link prefetch={false} className="button button-secondary" href="/resources">Resource library</Link>
  </section>;

  const status = query.status && Object.hasOwn(reviewFilters, query.status) ? query.status as keyof typeof reviewFilters : "open";
  const parsedPage = Number(query.page);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 && parsedPage <= 10_000 ? parsedPage : 1;
  const detail = id.success ? await reviewContribution(id.data, actor.id).catch((error) => {
    if (error instanceof ContributionError && error.status === 404) notFound();
    throw error;
  }) : null;
  const queue = detail ? null : await listReviewQueue(status, (page - 1) * 30);

  return <section className="section-shell resource-shell resource-contribution-page">
    <nav className="resource-actions" aria-label="Resource review">
      <Link prefetch={false} className="data-guide-link" href="/admin">Admin dashboard</Link>
      <Link prefetch={false} className="data-guide-link" href="/admin/resource-library">Library operations</Link>
      <Link prefetch={false} className="data-guide-link" href="/resources">Resource library</Link>
      {detail ? <a className="data-guide-link" href={base}>Review queue</a> : null}
    </nav>
    <h1>Resource contribution review</h1>
    {detail ? <ReviewDetail detail={detail} mayPublish={canPublishContributions(actor)} /> : null}
    {queue ? <>
      <form method="get" action={base} className="resource-review-filters">
        <label>Status<select name="status" defaultValue={status}>
          {Object.entries(reviewFilters).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <button className="button button-secondary" type="submit">Filter queue</button>
      </form>
      {queue.items.length ? <ul className="resource-contribution-list">{queue.items.map((record) => <li className="resource-detail-panel" key={record.id}>
        <div className="resource-contribution-heading">
          <h2><a href={`${base}?id=${record.id}`}>{record.fields.title || contributionKinds[record.fields.kind]}</a></h2>
          <span className="resource-contribution-status">{record.status === "published" && record.fields.kind === "report" ? "Resource withdrawn" : contributionStates[record.status]}</span>
        </div>
        <p>{contributionKinds[record.fields.kind]} · <time dateTime={record.updatedAt}>{timestamp.format(new Date(record.updatedAt))}</time></p>
      </li>)}</ul> : <p>No contributions match this status.</p>}
      <nav className="resource-actions" aria-label="Review queue pages">
        {page > 1 ? <a className="button button-secondary" href={`${base}?status=${status}&page=${page - 1}`}>Previous</a> : null}
        {queue.hasMore ? <a className="button button-secondary" href={`${base}?status=${status}&page=${page + 1}`}>Next</a> : null}
      </nav>
    </> : null}
  </section>;
}
