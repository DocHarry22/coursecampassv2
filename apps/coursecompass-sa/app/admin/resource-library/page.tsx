import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Files, Layers3, ListChecks } from "lucide-react";
import { can, getEffectiveAdminRole, requireAppUser } from "@/lib/server-auth";
import { canReviewContributions } from "@/lib/resources/contribution-access";
import { operationsReport } from "@/lib/resources/coverage";
import { publisherHosts, stateNames } from "@/lib/resources/health";
import { BatchIntake, HealthList } from "./Operations";
import "../../resources/resources.css";
import "./library.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Library operations", robots: { index: false, follow: false } };

export default async function LibraryOperations() {
  const actor = await requireAppUser("/admin/resource-library");
  if (!canReviewContributions(actor)) return <section className="section-shell resource-contribution-page">
    <h1>Library operations require editorial access</h1>
    <Link href="/resources">Resource library</Link>
  </section>;
  const { coverage, pending, demand, hours, health } = await operationsReport();
  const allowImport = can(getEffectiveAdminRole(actor), "data.import");
  const stats = [
    { title: "Library entries", value: coverage.total, Icon: BookOpen },
    { title: "Source directories", value: coverage.directories, Icon: Layers3 },
    { title: "Publisher PDF links", value: coverage.assets, Icon: Files },
    { title: "Paper and memo pairs", value: coverage.pairs, Icon: ListChecks },
  ];
  return <section className="section-shell resource-shell resource-contribution-page library-ops">
    <nav className="resource-actions" aria-label="Library administration">
      <Link href="/admin" prefetch={false}>Admin dashboard</Link>
      <Link href="/admin/resource-contributions" prefetch={false}>Review submissions</Link>
      <Link href="/resources" prefetch={false}>Public library</Link>
    </nav>
    <h1>Library operations</h1>
    <div className="library-stat-grid">{stats.map(({ title, value, Icon }) =>
      <div key={title}><Icon size={22} aria-hidden="true"/><strong>{value}</strong>{title}</div>)}</div>
    <nav className="resource-actions" aria-label="On this page">
      <a href="#checks">Source checks</a>
      {allowImport ? <a href="#intake">Batch intake</a> : null}
      <a href="#coverage">Coverage & demand</a>
    </nav>
    <section id="checks" className="resource-detail-panel">
      <h2>Source checks</h2>
      <p>Check publisher links for access problems and changes. A first check records a comparison sample. Scheduled batches use up to four different publisher sites. Review the full document before accepting an update.</p>
      <HealthList health={health} labels={stateNames} />
    </section>
    {allowImport ? <section id="intake" className="resource-detail-panel">
      <h2>Batch intake</h2>
      <p>Preview up to 25 publisher links. Staged rows go to the editorial queue for review.</p>
      <BatchIntake hosts={publisherHosts} />
    </section> : null}
    <section id="coverage" className="resource-detail-panel">
      <h2>Coverage & demand</h2>
      <p>{coverage.total - coverage.directories} individual entries and {coverage.directories} directories. Entries can cover several grades, provinces or languages. Counts use recorded tags.</p>
      <div className="library-coverage">{Object.entries(coverage.breakdowns).map(([name, rows]) =>
        <details key={name}><summary>{name} ({rows.length})</summary>
          <dl>{rows.map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>
        </details>)}</div>
      <h3>Missing paper or memo</h3>
      {coverage.incomplete.length ? <ul>{coverage.incomplete.map((r) =>
        <li key={r.id}><Link href={`/resources/${r.id}`}>{r.title}</Link></li>)}</ul> : <p>Every listed paper set has a question paper and marking guide.</p>}
      <h3>November 2025 NSC · English material to check</h3>
      <p>The checklist covers both papers in seven Grade 12 subjects, including answer books and map requirements. A paper and memo pair can still need supporting material.</p>
      {coverage.examGaps.length ? <ul>{coverage.examGaps.map(row => <li key={row.id}>
        {row.listed ? <Link prefetch={false} href={`/resources/${row.id}`}>{row.subject} Paper {row.number}</Link>
          : <strong>{row.subject} Paper {row.number}</strong>} · {row.missing.join(", ")}
      </li>)}</ul> : <p>No gaps found in the selected subjects.</p>}
      <h3>Review workload</h3>
      <p>{pending?.total ?? 0} submissions awaiting a decision. {pending?.oldest ? "Oldest submission received " + pending.oldest.slice(0, 10) + "." : ""}</p>
      <p>{hours == null ? "No reviews started in the past 30 days." : `Average time to first review over 30 days is ${hours.toFixed(1)} hours.`}</p>
      <h3>Searches with no results · 30 days</h3>
      {demand.length ? <ul>{demand.map(({ topic, hits }) => <li key={topic}>{topic} · {hits}</li>)}</ul>
        : <p>No tracked topics have returned empty results in this period.</p>}
    </section>
  </section>;
}
