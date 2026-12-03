import type { Metadata } from "next";
import Link from "next/link";
import { contentText, getPublishedContent } from "@/lib/managed-content";

export const metadata: Metadata = {
  title: "Learnerships and Apprenticeships",
  description:
    "Understand South African learnership, apprenticeship and workplace-training routes and how to verify opportunities safely.",
  alternates: { canonical: "/learnerships" },
};

const routes = [
  {
    title: "Learnership",
    text: "A structured route that combines learning with workplace experience and should lead towards a recognised qualification or part-qualification.",
  },
  {
    title: "Apprenticeship",
    text: "A workplace-based route commonly associated with a trade, practical training and the steps required to become a qualified artisan.",
  },
  {
    title: "Internship or graduate programme",
    text: "Work experience for students or graduates. It is not automatically a learnership and may have different qualification and employment terms.",
  },
];

export default async function LearnershipsPage() {
  const managedRecords = await getPublishedContent("learnership");
  return (
    <>
      <section className="page-hero">
        <div className="section-shell page-hero-grid">
          <div>
            <div className="eyebrow"><span /> Learn while you work</div>
            <h1>Find workplace learning without guessing what the label means.</h1>
          </div>
          <div className="preview-notice" role="note">
            <strong>Verified-first directory.</strong>
            <span>{managedRecords.length ? `${managedRecords.length} administrator-published workplace-learning record${managedRecords.length === 1 ? "" : "s"} currently passed source verification.` : "No current vacancy has passed the provider and source checks yet."}</span>
          </div>
        </div>
      </section>

      <section className="section-shell content-section">
        <div className="resource-grid">
          {managedRecords.map((record) => <article className="resource-card" key={record.id}><span className="data-chip">Verified · {record.academicYear}</span><h2>{record.title}</h2><p>{contentText(record.payload, "summary", "A source-verified workplace-learning record.")}</p><Link className="text-link" href={`/catalogue/learnership/${record.slug}`}>View verified details →</Link></article>)}
          {routes.map((route) => (
            <article className="resource-card" key={route.title}>
              <span className="data-chip">Route explainer</span>
              <h2>{route.title}</h2>
              <p>{route.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-shell article-layout">
        <article className="article-body">
          <h2>Start with the outcome</h2>
          <p>
            Before applying, identify the qualification, part-qualification or
            trade outcome, the training provider, the workplace host and the
            organisation responsible for assessment. The opportunity should make
            these roles understandable. If the advertisement promises only a
            stipend but cannot explain the learning outcome, investigate further.
          </p>

          <h2>Where to search</h2>
          <ul>
            <li>Official employer careers and vacancy pages.</li>
            <li>The relevant SETA&apos;s official opportunity notices.</li>
            <li>Accredited training providers and public colleges using their official channels.</li>
            <li>Official public employment or youth-opportunity services where the named provider can be verified.</li>
          </ul>

          <h2>Check before you send documents</h2>
          <ol>
            <li>Confirm that the employer or provider exists and owns the application channel.</li>
            <li>Check the named qualification or occupational route with the appropriate official qualification body.</li>
            <li>Read the entry criteria, location, duration, workplace expectations and any stipend terms.</li>
            <li>Use the official form or portal and keep proof of submission.</li>
            <li>Never pay an individual to secure a learnership, interview or trade-test place.</li>
          </ol>

          <h2>Prepare for practical selection</h2>
          <p>
            Keep your latest results, a simple CV and the documents requested in
            the official advert ready. Be prepared to explain why the work
            interests you, how you approach safety and reliability, and what you
            have learned from school projects, community activities, part-time
            work or practical hobbies.
          </p>
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Mining pathways</h2>
            <p>Explore operations, plant, maintenance and environmental learning routes.</p>
            <Link className="button button-primary" href="/learnerships/mining">Mining learnership guide</Link>
          </div>
          <div className="aside-card">
            <h2>Current status</h2>
            <p>All source-sensitive opportunities remain pending verification until an official provider record is attached.</p>
          </div>
        </aside>
      </section>
    </>
  );
}
