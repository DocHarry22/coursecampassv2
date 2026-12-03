import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Mining Learnerships in South Africa",
  description:
    "A practical, source-first guide to mining learnerships, apprenticeships and workplace pathways in South Africa.",
  alternates: { canonical: "/learnerships/mining" },
};

export default function MiningLearnershipsPage() {
  return (
    <>
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <Link href="/learnerships">Learnerships</Link><span aria-hidden="true">/</span><span>Mining</span>
          </nav>
          <span className="data-chip">Demonstration guide — pending verification</span>
          <h1>How to search for mining learnerships</h1>
          <p>Look beyond a single job title: mines depend on operations, processing, maintenance, safety and environmental teams.</p>
        </div>
      </section>

      <div className="section-shell article-layout">
        <article className="article-body">
          <div className="preview-notice" role="note">
            <strong>No live vacancies yet.</strong>
            <span>This page is an exploration guide. It does not claim that a named mine, employer or training intake is currently open.</span>
          </div>

          <h2>Mining includes many learning routes</h2>
          <p>
            A mine is a connected system. Entry routes may relate to extraction,
            mineral processing, engineering maintenance, laboratories, surveying,
            logistics, occupational health, safety, water or environmental
            control. Search by the work area as well as the word “mining”.
          </p>

          <h2>Operations and mineral processing</h2>
          <p>
            Workplace learning may support plant operation, process control,
            sampling, mineral processing or production support. Read the advert
            carefully to understand whether the route leads to an occupational
            qualification, workplace experience or preparation for a specific
            role.
          </p>

          <h2>Engineering and artisan pathways</h2>
          <p>
            Mines also develop electricians, fitters and turners, millwrights,
            boilermakers, welders, diesel mechanics, instrument mechanicians and
            other technical workers. These routes may be apprenticeships rather
            than learnerships and can involve formal trade-development steps.
            Confirm the exact route and assessment process in the official advert.
          </p>

          <h2>Safety, health and environmental work</h2>
          <p>
            Some opportunities support mine safety, occupational hygiene,
            environmental monitoring, rehabilitation, water quality or community
            programmes. The required subjects and qualifications differ by role;
            do not assume one mining opportunity has the same entry criteria as
            another.
          </p>

          <h2>Official sources to use</h2>
          <ul>
            <li>The mining company&apos;s official careers or vacancy page.</li>
            <li>The Mining Qualifications Authority&apos;s official opportunity information where relevant.</li>
            <li>The named accredited provider&apos;s official channel, checked against the appropriate qualification or quality-assurance body.</li>
            <li>Public college and official employment-service notices that identify the actual host and application route.</li>
          </ul>

          <h2>Check every advert</h2>
          <ol>
            <li>Confirm the host employer, work site and training provider.</li>
            <li>Read the school-subject, qualification, location and eligibility requirements exactly as published.</li>
            <li>Understand fitness, medical, safety or site-access steps without assuming that they guarantee selection.</li>
            <li>Check what qualification, credit, trade path or experience the programme is intended to provide.</li>
            <li>Apply through the official channel and never pay for a guaranteed place.</li>
          </ol>

          <h2>Show practical readiness</h2>
          <p>
            Mining workplaces value safety awareness, teamwork, reliability and
            careful following of procedures. In an application, use real examples
            from school, sport, projects, family responsibilities, community work
            or practical tasks to show those habits. Do not claim certificates or
            experience you do not have.
          </p>
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Good search terms</h2>
            <p>Try the role family plus “learnership”, “apprenticeship”, “workplace training” or “candidate programme”.</p>
          </div>
          <div className="aside-card">
            <h2>Explore mining careers</h2>
            <p>Compare professional, technician, plant and artisan directions before you apply.</p>
            <Link className="button button-primary" href="/careers">Browse careers</Link>
          </div>
          <div className="aside-card">
            <h2>Verification first</h2>
            <Link className="text-link" href="/disclaimer">Read the data disclaimer <span aria-hidden="true">→</span></Link>
          </div>
        </aside>
      </div>
    </>
  );
}
