import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, ExternalLink } from "lucide-react";
import { resourceAccessLabels, resourceCollections } from "@/lib/resources/catalogue";
import { getPublishedResource, getPublishedResources } from "@/lib/resources/published";
import { resourceLibraryHref } from "@/lib/resources/query";
import { chatGPTSignInPath, getChatGPTUser } from "@/app/chatgpt-auth";
import { ResourceBookmarkButton } from "../ResourceBookmarkButton";
import { examChecklist, workbookId } from "@/lib/resources/study";
import { WorkbookFinder } from "../WorkbookFinder";
import { PublisherDocuments, publisherIssues } from "../PublisherDocuments";
import { packHref, studyPacks } from "@/lib/resources/packs";
import "../resources.css";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const checkedDate = new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium", timeZone: "Africa/Johannesburg" });


export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resource = await getPublishedResource((await params).id).catch(() => null);
  if (!resource) return { title: "Resource not found", robots: { index: false } };
  return { title: resource.title, description: resource.summary, alternates: { canonical: `/resources/${resource.id}` } };
}

export default async function ResourceDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const [catalogue, viewer] = await Promise.all([getPublishedResources().catch(() => null), getChatGPTUser()]);
  if (!catalogue) return <section className="section-shell resource-shell resource-saved">
    <h1>Resource temporarily unavailable</h1>
    <p role="status">The listing could not load. <a href={"/resources/" + encodeURIComponent(id)}>Try again</a></p>
  </section>;
  const resource = catalogue.find((item) => item.id === id);
  if (!resource) notFound();
  const packs = studyPacks(resource);
  const issues = await publisherIssues(resource);
  const brokenSource = issues.blocked.has(resource.sourceUrl);
  const collection = resourceCollections[resource.collection];
  const isExternal = resource.sourceUrl.startsWith("https:");
  const exam = examChecklist.find(row => row.id === id && row.subject === resource.subject && resource.year === 2025 && resource.session === "November");
  const otherPaper = exam && examChecklist.find(row => row.subject === exam.subject && row.id !== id);
  const sibling = otherPaper && catalogue.find(item => item.id === otherPaper.id && item.subject === exam?.subject
    && item.year === resource.year && item.session === resource.session);
  const related = catalogue.filter((item) => item.id !== resource.id && item.id !== sibling?.id
    && item.collection === resource.collection && (!resource.subject || item.subject === resource.subject)).slice(0, 4);
  const details = [
    ["Publisher", resource.publisher],
    ["Province", resource.provinces?.join(", ")],
    ["Year", resource.year],
    ["Exam session", resource.session],
    ["Grade or study level", resource.levels?.join(", ")],
    ["Subject", resource.subject],
    ["Language", resource.languages?.join(", ")],
    ["Access", resourceAccessLabels[resource.access]],
  ].filter(([, value]) => value);

  return (
    <article className="resource-detail">
      <section className="resource-detail-head">
        <div className="section-shell resource-shell">
          <nav className="resource-breadcrumb" aria-label="Breadcrumb">
            <Link href="/resources" prefetch={false}>Resource library</Link><span aria-hidden="true">/</span>
            <a href={resourceLibraryHref({ collection: resource.collection })}>{collection}</a>
          </nav>
          <div className="resource-detail-type">{resource.type}{resource.archived ? " · Archived edition" : ""}{resource.editorialImport ? " · Editor reviewed" : ""}{resource.communityReviewed ? " · Community reviewed" : ""}</div>
          <h1>{resource.title}</h1>
          <p>{resource.summary}</p>
          <div className="resource-detail-actions">{viewer?.preview ? "Read-only preview" : viewer ? (
            <ResourceBookmarkButton resourceId={resource.id} hasPack={packs.length > 0} />
          ) : <Link className="button button-white" href={chatGPTSignInPath(`/resources/${resource.id}`)}>Sign in to save</Link>}</div>
        </div>
      </section>
      {id === workbookId && isExternal && !brokenSource ? <WorkbookFinder params={await searchParams} source={resource.sourceUrl} /> : null}
      <div className="section-shell resource-shell resource-detail-layout">
        <section className="resource-detail-panel" aria-labelledby="resource-read-title">
          <h2 id="resource-read-title">{resource.checklist ? "Checklist" : resource.assets ? "Documents" : "Access this resource"}</h2>
          {packs.length > 0 && <nav className="resource-actions" aria-label="Study packs">{packs.map(({ selection }) =>
            <a className="button button-secondary" key={selection.language} href={packHref(selection)}>Build a study pack · {selection.language}</a>)}</nav>}
          {exam?.maps ? <p className="resource-access-note"><strong>Mapwork requires two separate maps.</strong> Ask your teacher for the topographical and orthophoto maps of {exam.maps}. They are not included here.</p> : null}
          {resource.access === "community-pdf" ? <>
            <p>Student-contributed material, checked by an editor. This greyscale copy contains page images. Text selection and embedded links are unavailable.</p>
            <div className="resource-actions">
              <a href={resource.sourceUrl} target="_blank" rel="noreferrer" className="button button-primary">Open PDF</a>
              <a href={resource.sourceUrl+"?download=1"} className="button button-secondary">Download PDF</a>
            </div>
          </> : resource.checklist ? (
            <>
              <ul className="resource-checklist">{resource.checklist.map((item) => <li key={item}>{item}</li>)}</ul>
              <a href={`/resources/${resource.id}/download`} className="button button-primary">
                <Download size={18} aria-hidden="true" />Download checklist PDF
              </a>
            </>
          ) : resource.assets ? (
            <PublisherDocuments assets={resource.assets} issues={issues} />
          ) : brokenSource ? (
            <p className="resource-form-error">Publisher link unavailable. Report the link or <Link prefetch={false} href="/resources">browse other resources</Link>.</p>
          ) : (
            <>
              {resource.access === "institution" ? <p>Open the institution’s access guide. Depending on the course, you may need your own student sign-in.</p> : null}
              <a href={resource.sourceUrl} target={isExternal ? "_blank" : undefined} rel={isExternal ? "noreferrer" : undefined} className="button button-primary">
                {resource.access === "institution" ? "Open institution access guide" : isExternal ? "Open publisher’s page" : "Read online"}
                {isExternal ? <ExternalLink size={17} aria-hidden="true" /> : null}
              </a>
            </>
          )}
          {sibling ? <a className="exam-sibling" href={`/resources/${sibling.id}`}>{sibling.title}</a> : null}
          {resource.collection === "funding" ? <p className="resource-access-note">For current funding status and eligibility, <Link href="/bursaries" prefetch={false}>browse the bursary directory</Link>.</p> : null}
        </section>

        <aside className="resource-detail-panel resource-source" aria-labelledby="resource-source-title">
          <h2 id="resource-source-title">Source details</h2>
          <dl>{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p>Source checked <time dateTime={resource.checkedOn}>{checkedDate.format(new Date(resource.checkedOn))}</time></p>
          {brokenSource ? <p>Publisher index unavailable</p> : <a href={resource.sourceUrl} target={isExternal ? "_blank" : undefined} rel={isExternal ? "noreferrer" : undefined}>
            {isExternal ? "Visit the original source" : resource.access === "community-pdf" ? "View reviewed copy" : "More Course Compass guidance"}
          </a>}
          {resource.reviewEvidenceUrl && resource.reviewEvidenceUrl !== resource.sourceUrl
            ? <a href={resource.reviewEvidenceUrl} target="_blank" rel="noreferrer">Evidence for the latest correction</a> : null}
          <a href={`/resources/contribute?kind=correction&resource=${resource.id}`}>Suggest a correction</a>
          <a href={`/resources/contribute?kind=report&resource=${resource.id}`}>Report an issue privately</a>
        </aside>
      </div>
      {related.length ? (
        <section className="section-shell resource-shell resource-planning" aria-labelledby="resource-related-title">
          <h2 id="resource-related-title">Related resources</h2>
          <nav aria-label="Related resources">{related.map(({ id, title }) => <a key={id} href={`/resources/${id}`}>{title}</a>)}</nav>
        </section>
      ) : null}
    </article>
  );
}
