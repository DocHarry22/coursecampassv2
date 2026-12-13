import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";
import { getSourceRegister, sourceGroups, type SourceGroup } from "@/lib/resources/source-register";
import "../resources.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Source register",
  description: "Find the publishers, document editions and review dates behind Course Compass resources, admissions, courses and funding.",
  alternates: { canonical: "/resources/sources" },
};

const pageSize = 24;
type SearchParams = Record<string, string | string[] | undefined>;

export default async function SourceRegister({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const read = (name: string) => {
    const value = params[name];
    return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) ?? "";
  };
  const q = read("q");
  const groupValue = read("group");
  const group = Object.hasOwn(sourceGroups, groupValue) ? groupValue as SourceGroup : "";
  const { rows, unavailable } = await getSourceRegister(group);
  const words = q.toLocaleLowerCase("en-ZA").split(/\s+/).filter(Boolean);
  const matches = rows.filter((row) => {
    const text = [row.record, row.sourceTitle, row.publisher, row.scope, row.year].join(" ").toLocaleLowerCase("en-ZA");
    return words.every((word) => text.includes(word));
  }).sort((a, b) => b.checkedOn.localeCompare(a.checkedOn) || a.record.localeCompare(b.record, "en-ZA"));
  const lastPage = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(lastPage, Math.max(1, Math.floor(Number(read("page")) || 1)));
  const visible = matches.slice((page - 1) * pageSize, page * pageSize);

  function pageHref(number: number) {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (group) query.set("group", group);
    if (number > 1) query.set("page", String(number));
    return `/resources/sources${query.size ? `?${query}` : ""}#source-results`;
  }

  return <div className="data-guide">
    <header className="resource-detail-head">
      <div className="section-shell resource-shell">
        <nav className="resource-breadcrumb" aria-label="Breadcrumb"><Link href="/resources">Resource library</Link><span aria-hidden="true">/</span><span aria-current="page">Source register</span></nav>
        <h1>Source register</h1>
        <p>See where Course Compass gets its data, which record each source supports and when it was checked.</p>
      </div>
    </header>
    <div className="section-shell resource-shell data-guide-body">
      <form className="data-source-search" method="get" action="/resources/sources#source-results" role="search" aria-label="Source register">
        <label>Search sources<input type="search" name="q" maxLength={100} defaultValue={q} placeholder="Try engineering or NSFAS" /></label>
        <label>Used in<select name="group" defaultValue={group}><option value="">All areas</option>{Object.entries(sourceGroups).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
        <button className="button button-primary" type="submit"><Search size={17} aria-hidden="true" />Search</button>
      </form>
      <div className="data-guide-links">
        <Link href="/resources/methodology">How the figures are calculated</Link>
        <Link href="/corrections">Report a correction</Link>
      </div>
      <section id="source-results" className="data-guide-anchor" aria-labelledby="sources-heading">
        <h2 id="sources-heading">{matches.length} {matches.length === 1 ? "source reference" : "source references"}</h2>
        {unavailable.length ? <p role="status">Some references are temporarily unavailable in {unavailable.map((key) => sourceGroups[key]).join(" and ")}.</p> : null}
        {visible.length === 0 ? <p>Try a publisher name, course, title or intake year.</p> : null}
        <div className="data-source-grid">
          {visible.map((row, index) => <article className="resource-detail-panel" key={`${row.recordHref}-${row.url}-${index}`}>
            <p className="data-source-category">{sourceGroups[row.group]} · {row.status}</p>
            <h3>{row.record}</h3>
            <p><strong>{row.sourceTitle}</strong><br />{row.publisher}</p>
            <p>{row.scope}</p>
            <p className="resource-card-meta">{row.year ? `Edition or intake ${row.year} · ` : ""}Checked <time dateTime={row.checkedOn}>{row.checkedOn}</time></p>
            <div className="data-guide-links">
              <a href={row.url} target="_blank" rel="noreferrer">Open official source <ExternalLink size={15} aria-hidden="true" /></a>
              <Link href={row.recordHref} prefetch={false}>See where it is used</Link>
            </div>
          </article>)}
        </div>
        {lastPage > 1 ? <nav className="resource-pagination" aria-label="Source register pages">
          {page > 1 ? <Link href={pageHref(page - 1)} className="button button-secondary" prefetch={false}>Previous</Link> : null}
          <span>Page {page} of {lastPage}</span>
          {page < lastPage ? <Link href={pageHref(page + 1)} className="button button-secondary" prefetch={false}>Next</Link> : null}
        </nav> : null}
      </section>
    </div>
  </div>;
}
