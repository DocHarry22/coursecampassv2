import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAppUser } from "@/lib/server-auth";
import {
  canWithdrawContribution, contributionIdSchema, contributionKinds, contributionStates, isEditableContribution,
} from "@/lib/resources/contribution-fields";
import { accountContributions, ownerContributionHistory, resourceContributionsEnabled } from "@/lib/resources/contributions";
import { WithdrawContribution } from "./WithdrawContribution";
import "../resources.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My contributions", robots: { index: false, follow: false } };

const timestamp = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Johannesburg" });

export default async function ContributionsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const selected = contributionIdSchema.safeParse((await searchParams).id);
  const owner = await requireAppUser(selected.success ? `/resources/contributions?id=${selected.data}` : "/resources/contributions");
  const account = await accountContributions(owner.id);
  const active = selected.success ? account.contributions.find((item) => item.id === selected.data) : null;
  if (selected.success && !active) notFound();
  const history = active ? await ownerContributionHistory(owner.id, active.id) : [];
  const records = active ? [active] : account.contributions;
  const enabled = resourceContributionsEnabled();

  return <section className="section-shell resource-shell resource-contribution-page">
    <nav className="resource-actions" aria-label="Resource contributions">
      <Link prefetch={false} className="data-guide-link" href="/resources">Resource library</Link>
      {active ? <Link prefetch={false} className="data-guide-link" href="/resources/contributions">All my contributions</Link> : null}
    </nav>
    <h1>My contributions</h1>
    <div className="resource-contribution-columns">
      <section aria-label="Your submissions">
        {enabled ? <Link prefetch={false} className="button button-primary" href="/resources/contribute">New contribution</Link> : null}
        {records.length ? <ul className="resource-contribution-list">{records.map((record) => {
          const reportTakenDown = record.status === "published" && record.fields.kind === "report";
          return <li className="resource-detail-panel" key={record.id}>
            <div className="resource-contribution-heading">
              <h2>{record.fields.title || contributionKinds[record.fields.kind]}</h2>
              <span className="resource-contribution-status">{reportTakenDown ? "Resource withdrawn" : contributionStates[record.status]}</span>
            </div>
            {record.document ? <p>Community PDF · Rebuilt page copy</p> : null}
            <p>Updated <time dateTime={record.updatedAt}>{timestamp.format(new Date(record.updatedAt))}</time></p>
            {record.feedback ? <p><strong>Reviewer feedback</strong> {record.feedback}</p> : null}
            <div className="resource-actions">
              {enabled && isEditableContribution(record.status) ? <a className="button button-primary" href={`/resources/contribute?draft=${record.id}`}>Edit contribution</a> : null}
              {record.status === "published" && !reportTakenDown && record.resourceId ? <a className="button button-primary" href={`/resources/${record.resourceId}`}>View resource</a> : null}
              {!active ? <a className="button button-secondary" href={`/resources/contributions?id=${record.id}`}>View history</a> : null}
              {canWithdrawContribution(record.status) && !reportTakenDown
                ? <WithdrawContribution id={record.id} revision={record.revision} live={record.status === "published"} /> : null}
            </div>
            {active && history.length ? <ul className="resource-event-list" aria-label="Contribution history">{history.map((event, index) =>
              <li key={`${event.createdAt}-${index}`}>
                <strong>{event.action === "hide_resource" ? "Resource withdrawn" : contributionStates[event.status]}</strong>
                <time dateTime={event.createdAt}>{timestamp.format(new Date(event.createdAt))}</time>
                {event.feedback ? <p>{event.feedback}</p> : null}
              </li>)}</ul> : null}
          </li>;
        })}</ul> : <p>Your saved drafts and submitted items will appear here.</p>}
      </section>
      <aside className="resource-detail-panel" aria-labelledby="contribution-points">
        <h2 id="contribution-points">Contribution points</h2>
        <p className="resource-points-total">{account.balance} points</p>
        <p>Earn 10 points for a reviewed PDF or link that fills a verified gap, or 3 points for a published material correction. Pilot points are private and have no cash value.</p>
        <p>{account.dailyCap ? `${account.dailyCap} points per day maximum.` : "Point awards are currently paused."}</p>
        {account.ledger.length ? <details className="resource-contribution-details">
          <summary>Points history</summary>
          <ul className="resource-event-list">{account.ledger.map((entry) => <li key={entry.id}>
            <strong>{entry.points > 0 ? "+" : ""}{entry.points} · {entry.reason}</strong>
            <time dateTime={entry.createdAt}>{timestamp.format(new Date(entry.createdAt))}</time>
          </li>)}</ul>
        </details> : null}
      </aside>
    </div>
  </section>;
}
