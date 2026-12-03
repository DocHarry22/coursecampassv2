import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Guidance and Data Disclaimer",
  description:
    "Understand the limits of CourseCompass SA admission, funding and career guidance data.",
  alternates: { canonical: "/disclaimer" },
};

export default function DisclaimerPage() {
  return (
    <>
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span><span>Disclaimer</span>
          </nav>
          <span className="data-chip">Read before applying</span>
          <h1>Guidance is a starting point, not a guarantee.</h1>
          <p>CourseCompass helps you ask better questions. Official decision-makers provide the final answers.</p>
        </div>
      </section>

      <div className="section-shell article-layout">
        <article className="article-body">
          <div className="preview-notice" role="note">
            <strong>Demonstration content.</strong>
            <span>Unless a record explicitly says otherwise, source-sensitive requirements and opportunities in this MVP are pending official verification.</span>
          </div>

          <h2>No admission guarantee</h2>
          <p>
            An APS result or programme match does not guarantee admission.
            Institutions may use different APS methods, subject rules, capacity
            limits, selection tests, portfolios, interviews and other criteria.
            Meeting a stated minimum may allow an application; it does not mean
            that an offer will follow.
          </p>

          <h2>Requirements and deadlines change</h2>
          <p>
            Programme names, entry requirements, application dates, campuses,
            fees and available places can change between study cycles. Always
            check the institution&apos;s official prospectus, programme page and
            application portal for the cycle in which you plan to apply.
          </p>

          <h2>Funding and opportunity listings</h2>
          <p>
            Bursary, scholarship, learnership and apprenticeship information can
            close or change without notice. Confirm the opportunity on the
            provider&apos;s official site and never pay an unofficial person to
            secure a place. CourseCompass does not award funding or appoint
            candidates.
          </p>

          <h2>Career guidance</h2>
          <p>
            Career pages describe common routes, not the only route. Regulation,
            professional registration, workplace experience and employer
            requirements may apply. Confirm regulated-career information with
            the relevant South African professional council, public authority or
            qualification body.
          </p>

          <h2>How to verify a result</h2>
          <ol>
            <li>Match the institution, campus, qualification and study cycle exactly.</li>
            <li>Open the official prospectus or programme page owned by that institution.</li>
            <li>Check APS calculation rules and every required subject separately.</li>
            <li>Confirm the application deadline and submission channel on the official portal.</li>
            <li>Contact the official admissions or provider office if anything conflicts.</li>
          </ol>
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Data labels</h2>
            <p><strong>Demonstration</strong> means an example for exploring the product.</p>
            <p><strong>Pending verification</strong> means an official source still needs to be checked.</p>
          </div>
          <div className="aside-card">
            <h2>Keep planning</h2>
            <p>Use more than one route and more than one institution in your plan.</p>
            <Link className="text-link" href="/guides/aps-calculator-south-africa">Read the APS guide <span aria-hidden="true">→</span></Link>
          </div>
        </aside>
      </div>
    </>
  );
}
