import type { Metadata } from "next";
import Link from "next/link";
import { contentText, getPublishedContent } from "@/lib/managed-content";

export const metadata: Metadata = {
  title: "Bursaries and Funding",
  description:
    "Learn how to find and verify South African bursaries, scholarships and student funding opportunities.",
  alternates: { canonical: "/bursaries" },
};

const fundingRoutes = [
  {
    title: "Public financial aid",
    text: "Public funding may depend on the qualification, institution, household circumstances and the rules for that funding cycle.",
    source: "The relevant public funding body's official portal and notices.",
  },
  {
    title: "Institution funding",
    text: "Universities and colleges may administer merit awards, donor funds, hardship support and faculty-specific opportunities.",
    source: "The institution's official financial-aid or student-funding office.",
  },
  {
    title: "Employer and sector bursaries",
    text: "Employers, professional bodies and sector organisations may fund fields linked to scarce skills or their operational needs.",
    source: "The provider's official careers, bursary or opportunity channel.",
  },
];

export default async function BursariesPage() {
  const managedRecords = await getPublishedContent("bursary");
  return (
    <>
      <section className="page-hero">
        <div className="section-shell page-hero-grid">
          <div>
            <div className="eyebrow"><span /> Funding your next step</div>
            <h1>Build a funding plan, not a single application.</h1>
          </div>
          <div className="preview-notice" role="note">
            <strong>Verified-first directory.</strong>
            <span>{managedRecords.length ? `${managedRecords.length} administrator-published funding record${managedRecords.length === 1 ? "" : "s"} currently passed source verification.` : "No current funding opportunity has passed the publication gate yet."} The guide below remains useful while listings are reviewed.</span>
          </div>
        </div>
      </section>

      <section className="section-shell content-section">
        <div className="resource-grid">
          {managedRecords.map((record) => <article className="resource-card" key={record.id}><span className="data-chip">Verified · {record.academicYear}</span><h2>{record.title}</h2><p>{contentText(record.payload, "summary", "A source-verified funding record.")}</p><Link className="text-link" href={`/catalogue/bursary/${record.slug}`}>View verified details →</Link></article>)}
          {fundingRoutes.map((route) => (
            <article className="resource-card" key={route.title}>
              <span className="data-chip">Pending verification</span>
              <h2>{route.title}</h2>
              <p>{route.text}</p>
              <p><strong>Official source to confirm:</strong> {route.source}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-shell article-layout">
        <article className="article-body">
          <h2>Know what type of support you are applying for</h2>
          <p>
            A bursary or scholarship may cover some or all study costs, but the
            rules differ. Some awards are based on academic performance, some on
            financial need, some on a chosen field or location, and some include
            vacation work or a work-back obligation. A student loan is different
            because it normally creates a repayment obligation.
          </p>

          <h2>Build a strong shortlist</h2>
          <ol>
            <li>Start with funding administered by the institution where you intend to study.</li>
            <li>Search by your exact qualification or field, not only the word “bursary”.</li>
            <li>Check public, sector, employer and community-based routes where they apply to you.</li>
            <li>Record the official source, required documents, obligations and closing date.</li>
            <li>Apply to several suitable opportunities and keep proof of every submission.</li>
          </ol>

          <h2>Prepare documents safely</h2>
          <p>
            Opportunity requirements vary, but you may be asked for academic
            results, proof of an application or admission, identity and
            household information, a motivation, references or evidence linked
            to financial need. Check the official checklist before collecting
            or certifying documents. Submit sensitive information only through a
            verified channel.
          </p>

          <h2>Spot common warning signs</h2>
          <ul>
            <li>A request to pay an individual to “guarantee” funding.</li>
            <li>A form that asks for banking passwords, PINs or one-time passwords.</li>
            <li>A message that cannot be found on the named provider&apos;s official channels.</li>
            <li>Pressure to send identity documents to an unverified personal account.</li>
          </ul>
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Engineering focus</h2>
            <p>See how to search across engineering disciplines and industry sponsors.</p>
            <Link className="button button-primary" href="/bursaries/engineering">Engineering bursary guide</Link>
          </div>
          <div className="aside-card">
            <h2>Plan the timing</h2>
            <p>A funding deadline may differ from your study application deadline.</p>
            <Link className="text-link" href="/application-deadlines">Deadline checklist <span aria-hidden="true">→</span></Link>
          </div>
        </aside>
      </section>
    </>
  );
}
