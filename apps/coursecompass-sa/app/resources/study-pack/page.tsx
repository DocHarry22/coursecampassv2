import Link from "next/link";
import type { Metadata } from "next";
import { chatGPTSignInPath, getChatGPTUser } from "@/app/chatgpt-auth";
import { getApiAccountForRead } from "@/lib/server-auth";
import { getFeatureAccess, asMode } from "@/lib/access/policy";
import { getPublishedResources } from "@/lib/resources/published";
import { listPackProgress } from "@/lib/resources/bookmarks";
import { packHref, packPath, selectPack, studyPacks, type StudyPack } from "@/lib/resources/packs";
import { workbookHref, workbookId } from "@/lib/resources/study";
import { PublisherDocuments, publisherIssues } from "../PublisherDocuments";
import { PackPicker, PackChecklist } from "./PackControls";
import "../resources.css";
import "./pack.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Build a study pack",
  description: "Choose a past paper, find matching documents and print a revision checklist.",
  alternates: { canonical: packPath },
};

async function PackResult({ pack }: { pack: StudyPack }) {
  const { resource, selection, steps, documents, maps, missing, formulaSheet } = pack;
  const { id, sourceUrl } = resource;
  const [issues, viewer] = await Promise.all([publisherIssues(resource), getChatGPTUser()]);
  const owner = viewer && !viewer.preview ? await getApiAccountForRead().catch(() => undefined) : null;
  const progress = owner ? await listPackProgress(owner.id, id).catch(() => null) : [];
  const saved = progress?.find(entry => entry.language === selection.language);
  const href = packHref(selection);
  return <div id="pack" tabIndex={-1} className="pack-result">
    <section className="resource-detail-panel pack-files" aria-labelledby="pack-name">
      <div className="pack-meta">{selection.grade} · {selection.session} · {selection.language}</div>
      <h2 id="pack-name">{selection.subject} Paper {selection.paper}</h2>
      <p>{resource.publisher}</p>
      {maps && <p className="pack-warning"><strong>Maps missing.</strong> Ask your teacher for both the topographical and orthophoto maps of {maps} before starting mapwork.</p>}
      {missing.map(message => <p className="pack-warning" key={message}>{message}. Check with your teacher.</p>)}
      {formulaSheet && <p className="pack-note">The formula sheet is included in the question paper.</p>}
      <PublisherDocuments assets={documents} issues={issues} />
      <div className="pack-sources">
        {issues.blocked.has(sourceUrl) ? <p>Publisher index unavailable.</p>
          : <a href={sourceUrl} target="_blank" rel="noreferrer">Publisher index · website</a>}
        <a href={"/resources/" + id}>Source details</a>
        <a href={"/resources/contribute?kind=report&resource=" + id}>Report a broken link</a>
      </div>
    </section>
    <PackChecklist key={id + selection.language} id={id} steps={steps} language={selection.language}
      initial={saved?.completed} signIn={chatGPTSignInPath(href)}
      mode={viewer?.preview ? "preview" : !progress || owner === undefined ? "offline" : owner ? "owner" : viewer ? "restricted" : "guest"} />
  </div>;
}

export default async function PackPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const catalogue = await getPublishedResources().catch(() => null);
  const enabled = getFeatureAccess(asMode("guest"), "study_pack").allowed;
  const packs = enabled ? (catalogue ?? []).flatMap(studyPacks).sort(({ selection: a }, { selection: b }) =>
    b.grade.localeCompare(a.grade) || a.subject.localeCompare(b.subject) || a.paper.localeCompare(b.paper)
    || b.language.localeCompare(a.language) || b.session.localeCompare(a.session)) : [];
  const pack = selectPack(packs, await searchParams);
  return <article className="study-pack">
    <header className="resource-detail-head">
      <div className="section-shell resource-shell">
        <Link prefetch={false} href="/resources">Resource library</Link>
        <h1>Build a study pack</h1>
        <p>Choose a paper to see its matching files. Save data by opening one document at a time.</p>
      </div>
    </header>
    <div className="section-shell resource-shell pack-body">
      {packs.length > 0 && <PackPicker choices={packs.map(p => p.selection)} initial={(pack ?? packs[0]).selection} />}
      {pack ? <PackResult pack={pack} /> : <div id="pack" className="resource-empty" role="status">
        <h2>{!catalogue || !enabled ? "Study packs are temporarily unavailable" : "No matching study pack"}</h2>
        <p>Try a different selection or browse the library for individual documents.</p>
        <div className="resource-actions"><a className="button button-secondary" href={packPath}>Try again</a>
          <Link prefetch={false} className="data-guide-link" href="/resources?collection=past-papers">All past papers</Link></div>
      </div>}
      <nav className="pack-sources" aria-label="Other study resources">
        <Link prefetch={false} href="/resources?collection=past-papers">Browse past papers and directories</Link>
        {catalogue?.some(r => r.id === workbookId && r.sourceUrl.startsWith("https:")) &&
          <a href={workbookHref()}>Find Grades 1–3 workbooks</a>}
        <Link prefetch={false} href="/resources/contribute?kind=request">Request a missing resource</Link>
      </nav>
    </div>
  </article>;
}
