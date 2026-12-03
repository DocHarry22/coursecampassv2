import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Engineering Bursaries in South Africa",
  description:
    "A source-first guide to finding and checking South African engineering bursaries across study fields and industry sectors.",
  alternates: { canonical: "/bursaries/engineering" },
};

export default function EngineeringBursariesPage() {
  return (
    <>
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <Link href="/bursaries">Bursaries</Link><span aria-hidden="true">/</span><span>Engineering</span>
          </nav>
          <span className="data-chip">Demonstration guide — pending verification</span>
          <h1>How to search for engineering bursaries</h1>
          <p>Search by discipline, sector and qualification—then verify every opportunity with the organisation that offers it.</p>
        </div>
      </section>

      <div className="section-shell article-layout">
        <article className="article-body">
          <div className="preview-notice" role="note">
            <strong>No live listings yet.</strong>
            <span>This page does not claim that any engineering bursary is currently open. Opportunity records must be sourced and verified before publication.</span>
          </div>

          <h2>Search by your exact engineering direction</h2>
          <p>
            “Engineering” is a broad search term. Add the discipline you are
            applying for, such as chemical, civil, electrical, electronic,
            industrial, mechanical, metallurgical, mining, mechatronics or
            environmental engineering. Also check whether the funder includes
            engineering technology diplomas or occupational routes, because not
            every opportunity funds every qualification type.
          </p>

          <h2>Search where engineering skills are used</h2>
          <p>
            Potential funding may come from organisations working in mining and
            minerals processing, energy, water, transport, construction,
            manufacturing, telecommunications, municipalities, consulting or
            research. This is a search map, not a list of current sponsors.
            Confirm opportunities on the organisation&apos;s official bursary or
            careers channel.
          </p>

          <h2>Check the qualification carefully</h2>
          <ul>
            <li>Does the funder cover your exact discipline and qualification type?</li>
            <li>Must the programme be accredited or offered by a specified type of institution?</li>
            <li>Can a current student apply, or is the opportunity aimed at new entrants?</li>
            <li>Are there citizenship, residence, province, academic or financial-need criteria?</li>
            <li>Does the award include vacation work, mentoring or a work-back obligation?</li>
            <li>Which costs are covered, and which costs remain the learner&apos;s responsibility?</li>
          </ul>

          <h2>Use the official source chain</h2>
          <ol>
            <li>Find the announcement on the named funder&apos;s official website or verified careers channel.</li>
            <li>Read the full criteria and terms supplied by that funder.</li>
            <li>Confirm your qualification details with your institution&apos;s official programme information.</li>
            <li>Submit through the application channel named in the official announcement.</li>
            <li>Keep a copy of the criteria and submission confirmation.</li>
          </ol>

          <h2>Prepare a reusable application pack</h2>
          <p>
            Keep clean copies of your latest results, proof of study application
            or registration where required, a short motivation, a simple CV and
            the supporting documents listed by the funder. Tailor each
            motivation to the engineering field and the funder&apos;s stated purpose.
            Never include documents that were not requested, and never share
            banking credentials or security codes.
          </p>

          <h2>If a degree bursary does not fit</h2>
          <p>
            Look for funding linked to diplomas, higher certificates,
            learnerships, apprenticeships and artisan trades. Electrical,
            mechanical, instrumentation, fitting, welding and process routes can
            lead into engineering environments without following the same study
            path as a professional engineering degree.
          </p>
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Official sources to check</h2>
            <p>Funder careers pages, institution financial-aid offices, public funding bodies, SETAs and professional-sector organisations.</p>
          </div>
          <div className="aside-card">
            <h2>Match your route first</h2>
            <p>Clarify the programmes and alternative pathways that fit your subjects.</p>
            <Link className="button button-primary" href="/career-matcher">Find my path</Link>
          </div>
          <div className="aside-card">
            <h2>Data caution</h2>
            <Link className="text-link" href="/disclaimer">How verification labels work <span aria-hidden="true">→</span></Link>
          </div>
        </aside>
      </div>
    </>
  );
}
