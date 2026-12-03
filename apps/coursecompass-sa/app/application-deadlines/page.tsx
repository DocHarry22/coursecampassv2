import type { Metadata } from "next";
import Link from "next/link";
import { contentText, getPublishedContent } from "@/lib/managed-content";

export const metadata: Metadata = {
  title: "South African Application Deadlines",
  description:
    "Plan university, TVET, funding and workplace-training applications with a source-first deadline checklist.",
  alternates: { canonical: "/application-deadlines" },
};

const deadlineGroups = [
  {
    title: "Universities and universities of technology",
    text: "Opening and closing dates can differ by institution, applicant type and programme. Health sciences, design, selection and residence applications may follow separate timelines.",
    source: "The institution's official application portal, prospectus and admissions notices.",
  },
  {
    title: "TVET colleges",
    text: "Intakes and available programmes can vary by campus and term. Confirm whether the college uses its own portal or an official central application process.",
    source: "The college's official website or campus admissions office, supported by DHET information where relevant.",
  },
  {
    title: "Bursaries and financial aid",
    text: "Funding windows may not match institution application windows. Some opportunities require proof of application or admission, so plan both processes together.",
    source: "The funder's official portal, the institution's financial-aid office or the relevant public funding body.",
  },
  {
    title: "Learnerships and apprenticeships",
    text: "These opportunities are often advertised when an employer or training provider has a funded intake, rather than on one national academic calendar.",
    source: "The employer, SETA or accredited training provider's official vacancy channel.",
  },
];

export default async function ApplicationDeadlinesPage() {
  const managedRecords = await getPublishedContent("deadline");
  return (
    <>
      <section className="page-hero">
        <div className="section-shell page-hero-grid">
          <div>
            <div className="eyebrow"><span /> Application planning</div>
            <h1>Build a deadline plan you can verify.</h1>
          </div>
          <div className="preview-notice" role="note">
            <strong>Verified-first deadlines.</strong>
            <span>{managedRecords.length ? `${managedRecords.length} administrator-published deadline record${managedRecords.length === 1 ? "" : "s"} currently passed source verification.` : "No current closing date has passed the publication gate yet."} Confirm every date again on the official source before applying.</span>
          </div>
        </div>
      </section>

      <section className="section-shell content-section">
        <div className="resource-grid">
          {managedRecords.map((record) => <article className="resource-card" key={record.id}><span className="data-chip">Verified · {record.academicYear}</span><h2>{record.title}</h2><p>{contentText(record.payload, "summary", "A source-verified application deadline record.")}</p><Link className="text-link" href={`/catalogue/deadline/${record.slug}`}>View verified details →</Link></article>)}
          {deadlineGroups.map((group) => (
            <article className="resource-card" key={group.title}>
              <span className="data-chip">Source-sensitive</span>
              <h2>{group.title}</h2>
              <p>{group.text}</p>
              <p><strong>Official source to confirm:</strong> {group.source}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-shell article-layout">
        <article className="article-body">
          <h2>Set up your own application calendar</h2>
          <ol>
            <li>List each exact institution, campus, programme and opportunity you are considering.</li>
            <li>Record the opening date, closing date and official source separately.</li>
            <li>Check for earlier dates linked to selection tests, portfolios, auditions, accommodation or international applications.</li>
            <li>Add time to request school results, certified documents and any supporting information.</li>
            <li>Submit through the official channel and keep your confirmation or reference number.</li>
          </ol>

          <h2>Avoid a single-route plan</h2>
          <p>
            Include a balanced mix of programmes and pathways. A second
            institution, diploma, higher certificate, TVET programme or
            occupational route can keep your plan moving if one application is
            unsuccessful or closes before you are ready.
          </p>

          <h2>Deadline safety check</h2>
          <p>
            Search results, social posts and forwarded messages can be outdated.
            Treat them as leads only. The final check should be a notice or portal
            controlled by the institution, funder, SETA, training provider or
            employer named in the opportunity.
          </p>
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Prepare while you verify</h2>
            <p>Keep your results, identification and supporting-document checklist ready, but submit sensitive documents only through an official process.</p>
          </div>
          <div className="aside-card">
            <h2>Explore funding</h2>
            <p>Funding applications can have a separate timetable.</p>
            <Link className="text-link" href="/bursaries">Open the funding guide <span aria-hidden="true">→</span></Link>
          </div>
        </aside>
      </section>
    </>
  );
}
