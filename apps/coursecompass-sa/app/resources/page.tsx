import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen, BriefcaseBusiness, FileText, GraduationCap, LibraryBig, Search,
  SlidersHorizontal, WalletCards,
} from "lucide-react";
import {
  resourceAccessLabels, resourceCollections, type Resource, type ResourceCollection,
} from "@/lib/resources/catalogue";
import { getPublishedResources } from "@/lib/resources/published";
import { browseResources, readResourceQuery, resourceLibraryHref } from "@/lib/resources/query";
import { searchTopic } from "@/lib/resources/demand";
import { EmptySearch } from "./EmptySearch";
import { workbookId, workbookHref } from "@/lib/resources/study";
import "./resources.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "South African student resource library",
  description: "Find official South African past papers, marking guidelines, university prospectuses and student funding guides.",
  alternates: { canonical: "/resources" },
};

const collectionEntries = Object.entries(resourceCollections) as [ResourceCollection, string][];
const quickLinks = [
  { title: "Past papers", collection: "past-papers", icon: FileText },
  { title: "Prospectuses", collection: "prospectuses", icon: GraduationCap },
  { title: "Funding guides", collection: "funding", icon: WalletCards },
] as const;

const resourceIcons = {
  "past-papers": FileText, "study-guides": BookOpen, prospectuses: GraduationCap,
  funding: WalletCards, applications: FileText, "careers-and-trades": BriefcaseBusiness,
  "parents-and-educators": BookOpen, "sources-and-methods": LibraryBig,
};

function ResourceCard({ resource, href }: { resource: Resource; href?: string }) {
  const Icon = resourceIcons[resource.collection];
  return (
    <article className="resource-card">
      <div className="resource-card-top">
        <span className="resource-card-icon" data-collection={resource.collection}><Icon size={21} aria-hidden="true" /></span>
        <span>{resource.type}</span>
        {resource.archived ? <span className="resource-archived">Archived edition</span> : null}
      </div>
      <h3><a href={href ?? `/resources/${resource.id}`}>{resource.title}</a></h3>
      <p>{resource.summary}</p>
      <div className="resource-card-meta">
        <span>{resource.publisher}</span>
        <span>{resourceAccessLabels[resource.access]}</span>
        {resource.languages?.length && resource.languages.length <= 3 ? <span>{resource.languages.join(" · ")}</span> : null}
        {resource.communityReviewed ? <span>Community reviewed</span> : null}
      </div>
    </article>
  );
}

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ResourcesPage({ searchParams }: PageProps) {
  const query = readResourceQuery(await searchParams);
  const resources = await getPublishedResources().catch(() => null);
  if (!resources) return <section className="section-shell resource-shell resource-saved">
    <h1>Resource library</h1><p role="status">Resources could not load. Please try again.</p>
    <a className="button button-secondary" href={resourceLibraryHref(query, false)}>Retry search</a>
  </section>;
  const finder = resources.some(r => r.id === workbookId && r.sourceUrl.startsWith("https:"));
  const grade = /^Grade [1-3]$/i.test(query.level) ? query.level : undefined;
  const collectionSizes = resources.reduce<Partial<Record<ResourceCollection, number>>>((counts, resource) => {
    counts[resource.collection] = (counts[resource.collection] ?? 0) + 1;
    return counts;
  }, {});
  const { items, total, page, lastPage, facets } = browseResources(resources, query);
  const missingTopic = !total ? searchTopic(query.q) : undefined;
  const activeFacets = facets.filter(({ current }) => current);
  const filterCount = activeFacets.length + Number(Boolean(query.collection));
  const activeCollection = query.collection ? resourceCollections[query.collection] : "Browse resources";
  return (
    <div className="resource-hub">
      <section className="resource-hero">
        <div className="section-shell resource-shell">
          <div className="resource-hero-content">
            <h1>Resource library</h1>
            <p>Find South African exam papers, university prospectuses and funding guides in one place.</p>
            <form id="resource-search" className="resource-search" action="/resources#library-results" method="get" role="search" aria-label="Resource library">
              <div className="resource-search-input">
                <Search size={22} aria-hidden="true" />
                <label className="sr-only" htmlFor="resource-query">Search resources</label>
                <input id="resource-query" name="q" type="search" maxLength={100} defaultValue={query.q} placeholder="Try Grade 12 physics or NWU prospectus" />
              </div>
              <button type="submit" className="button button-primary">Search</button>
            </form>
            <nav className="resource-quick-links" aria-label="Popular collections">
              {quickLinks.map(({ title, collection, icon: Icon }) => (
                <a key={collection} href={resourceLibraryHref({ collection })}>
                  <Icon size={17} aria-hidden="true" />{title}
                </a>
              ))}
              <Link prefetch={false} href="/resources/study-pack"><BookOpen size={17} aria-hidden="true" />Build a study pack</Link>
              {finder ? <a href={workbookHref(grade, query.language)}><BookOpen size={17} aria-hidden="true" />Grades 1–3 workbooks</a> : null}
            </nav>
          </div>
        </div>
      </section>

      <div className="section-shell resource-shell resource-layout">
        <aside className="resource-sidebar">
          <nav aria-label="Resource collections" className="resource-collections">
            <h2>Collections</h2>
            <a href={resourceLibraryHref()} aria-current={query.collection ? undefined : "true"}>
              All resources <span>{resources.length}</span>
            </a>
            {collectionEntries.map(([key, label]) => (
              <a key={key} href={resourceLibraryHref({ collection: key })} aria-current={query.collection === key ? "true" : undefined}>
                {label}<span>{collectionSizes[key] ?? 0}</span>
              </a>
            ))}
          </nav>
        </aside>

        <section className="resource-results" id="library-results" aria-labelledby="resource-results-title">
          <div className="resource-results-head">
            <h2 id="resource-results-title">{activeCollection}</h2>
            <p>{total} {total === 1 ? "resource" : "resources"}{query.q ? <> for “{query.q}”</> : null}</p>
            <nav className="resource-actions" aria-label="Library account actions">
              <Link className="data-guide-link" href="/resources/saved" prefetch={false}>Saved resources</Link>
              <Link prefetch={false} className="data-guide-link" href="/resources/contribute">Contribute</Link>
              <Link prefetch={false} className="data-guide-link" href="/resources/contribute/pdf">Share a PDF</Link>
              <Link prefetch={false} className="data-guide-link" href="/resources/contributions">My contributions</Link>
            </nav>
          </div>

          {query.collection === "funding" ? (
            <div className="resource-funding-note">
              <p>For current opportunities, eligibility and deadlines, use the bursary directory.</p>
              <Link href="/bursaries" prefetch={false}>Browse bursaries</Link>
            </div>
          ) : null}

          <details className="resource-filters">
            <summary><SlidersHorizontal size={19} aria-hidden="true" /> Filters and sort{filterCount ? ` (${filterCount})` : ""}</summary>
            <div className="resource-filter-body">
              <div className="resource-filter-grid">
                <label>Collection
                  <select name="collection" form="resource-search" defaultValue={query.collection}>
                    <option value="">All collections</option>
                    {collectionEntries.map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                  </select>
                </label>
                {facets.filter(({ values }) => values.length).map(({ key, label, values, current }) => (
                  <label key={key}>{label}
                    <select name={key} aria-label={label} form="resource-search" defaultValue={current}>
                      <option value="">Any {label.toLowerCase()}</option>
                      {values.map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </label>
                ))}
                <label>Sort by
                  <select name="sort" form="resource-search" defaultValue={query.sort}>
                    <option value="relevance">{query.q ? "Relevance" : "Featured first"}</option>
                    <option value="newest">Latest edition</option>
                    <option value="title">Title A–Z</option>
                  </select>
                </label>
              </div>
              <div className="resource-actions">
                <button className="button button-primary" form="resource-search" type="submit">Apply filters</button>
                <a className="button button-secondary" href={resourceLibraryHref({ q: query.q })}>Reset filters</a>
              </div>
            </div>
          </details>

          {activeFacets.length ? (
            <nav className="resource-active-filters" aria-label="Applied filters">
              {activeFacets.map(({ key, current }) => (
                <a key={key} href={resourceLibraryHref({ ...query, [key]: "", page: 1 })} aria-label={`Remove filter ${current}`}>
                  {current}<span aria-hidden="true">×</span>
                </a>
              ))}
            </nav>
          ) : null}

          {items.length ? (
            <div className="resource-card-grid">{items.map((resource) => <ResourceCard key={resource.id} resource={resource}
              href={resource.id === workbookId && grade && finder ? workbookHref(grade, query.language) : undefined} />)}</div>
          ) : (
            <div className="resource-empty">
              <h3>No matching resources</h3>
              {missingTopic ? <EmptySearch topic={missingTopic} /> : null}
              <p>Try a subject, institution or shorter search. You can also clear the filters for a wider search.</p>
              <div className="resource-actions">
                <a className="button button-secondary" href={resourceLibraryHref()}>See all resources</a>
                <Link prefetch={false} className="button button-secondary" href="/resources/contribute?kind=request">Request a resource</Link>
              </div>
            </div>
          )}

          {lastPage > 1 ? (
            <nav className="resource-pagination" aria-label="Resource results pages">
              {page > 1 ? <a className="button button-secondary" href={resourceLibraryHref({ ...query, page: page - 1 })}>Previous</a> : null}
              <span>Page {page} of {lastPage}</span>
              {page < lastPage ? <a className="button button-secondary" href={resourceLibraryHref({ ...query, page: page + 1 })}>Next</a> : null}
            </nav>
          ) : null}
        </section>
      </div>

      <section className="section-shell resource-shell resource-planning" aria-labelledby="resource-planning-title">
        <h2 id="resource-planning-title">More Course Compass guidance</h2>
        <nav aria-label="Student planning and support">
          <Link href="/resources/sources" prefetch={false}>Source register</Link>
          <Link href="/resources/methodology" prefetch={false}>How calculations work</Link>
          <Link href="/resources/saved" prefetch={false}>Saved resources</Link>
          <Link href="/guides" prefetch={false}>Student guides</Link>
          <Link href="/aps-methods" prefetch={false}>APS methods</Link>
          <Link href="/application-deadlines" prefetch={false}>Application deadlines</Link>
          <Link href="/careers" prefetch={false}>Career guidance</Link>
          <Link href="/partners" prefetch={false}>School counsellors</Link>
          <Link href="/blog" prefetch={false}>Blog</Link>
          <Link href="/faq" prefetch={false}>FAQ</Link>
        </nav>
      </section>
    </div>
  );
}
