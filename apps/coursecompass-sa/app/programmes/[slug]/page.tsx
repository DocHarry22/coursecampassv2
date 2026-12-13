import type { Metadata } from "next";
import Link from "next/link";
import { ApplyLink } from "@/app/components/applications/ApplyLink";
import { notFound, redirect } from "next/navigation";
import { institutions, programmes } from "@/lib/coursecompass";

interface ProgrammePageProps { params: Promise<{ slug: string }> }

const programmeAliases: Record<string, string> = {
  "bsc-chemical-engineering": "wits-beng-chemical-engineering-demo",
};

function findProgramme(slug: string) {
  const id = programmeAliases[slug];
  return programmes.find((item) => item.slug === slug || item.id === id);
}

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function generateStaticParams() {
  return [...programmes.map((programme) => ({ slug: programme.slug })), { slug: "bsc-chemical-engineering" }];
}

export async function generateMetadata({ params }: ProgrammePageProps): Promise<Metadata> {
  const programme = findProgramme((await params).slug);
  if (!programme) return { title: "Pathway not found" };
  return { title: programme.name, description: `${label(programme.qualificationType)} demonstration pathway with transparent requirements status.` };
}

export default async function ProgrammeDetailPage({ params }: ProgrammePageProps) {
  const {slug}=await params;
  if(slug.startsWith("cc-")) redirect("/courses/"+encodeURIComponent(slug));
  const programme = findProgramme((await params).slug);
  if (!programme) notFound();
  const institution = institutions.find((item) => item.id === programme.institutionId);
  const alternatives = programme.alternativeProgrammeIds
    .map((id) => programmes.find((item) => item.id === id))
    .filter((item) => item !== undefined);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOccupationalProgram",
    name: programme.name,
    provider: institution ? { "@type": "EducationalOrganization", name: institution.name } : undefined,
    educationalProgramMode: programme.deliveryModes.map(label),
    description: programme.thresholdNotice,
  };

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} type="application/ld+json" />
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <Link href="/programmes">Programmes</Link><span aria-hidden="true">/</span>
            <span aria-current="page">{programme.name}</span>
          </nav>
          <span className="section-number">{institution?.name ?? "Provider to confirm"}</span>
          <h1>{programme.name}</h1>
          <p>{label(programme.qualificationType)} · {label(programme.route)} · {programme.faculty}</p>
        </div>
      </section>
      <div className="section-shell article-layout">
        <article className="article-body">
          <div className="preview-notice">
            <strong>Illustrative example</strong>
            <span>Not an official admission rule. Every threshold and programme detail below is pending current-year verification with the named institution or provider. <Link href="/courses">Search published intakes</Link></span>
          </div>

          <h2>Pathway snapshot</h2>
          <div className="detail-grid">
            <div className="detail-card" style={{ minHeight: "auto" }}><span className="card-kicker">Route</span><h3>{label(programme.route)}</h3></div>
            <div className="detail-card" style={{ minHeight: "auto" }}><span className="card-kicker">Delivery</span><h3>{programme.deliveryModes.map(label).join(", ")}</h3></div>
            <div className="detail-card" style={{ minHeight: "auto" }}><span className="card-kicker">Duration</span><h3>{programme.durationYears ? `${programme.durationYears} years (demo)` : "Confirm with provider"}</h3></div>
          </div>

          <h2>Stored example requirements</h2>
          <p>These values help demonstrate how CourseCompass explains a match or a gap. They must not be used as the final basis for an application.</p>
          <ul className="requirements-list">
            <li>{programme.minimumAps === null ? "No example APS stored; provider confirmation is required." : `CourseCompass example APS threshold: ${programme.minimumAps}.`}</li>
            {programme.subjectRequirements.map((requirement) => (
              <li key={requirement.id}><span><strong>{requirement.label}: {requirement.minimumMark}%</strong><br />{requirement.explanation}</span></li>
            ))}
          </ul>

          <h2>Alternative routes worth comparing</h2>
          {alternatives.length ? (
            <div className="resource-grid">
              {alternatives.map((alternative) => (
                <Link className="resource-card" href={`/programmes/${alternative.slug}`} key={alternative.id}>
                  <span className="card-kicker">{label(alternative.route)}</span>
                  <h3>{alternative.name}</h3>
                  <span className="data-chip">Demonstration</span>
                </Link>
              ))}
            </div>
          ) : <p>No curated alternative is connected yet. The matcher can still suggest related routes from the wider preview catalogue.</p>}
        </article>

        <aside className="article-aside" aria-label="Programme actions">
          <div className="aside-card">
            <span className="data-chip">Pending verification</span>
            <h2 style={{ marginTop: "1rem" }}>Data status</h2>
            <p>A source organisation is recorded, but this requirement has not been checked for the current academic year.</p>
          </div>
          <div className="aside-card"><h2>Check your example match</h2><p>Enter your own marks to see every included subject, threshold and gap.</p><Link className="button button-primary" href="/aps-calculator" style={{ marginTop: "1rem" }}>Check my marks ↗</Link></div>
          <div className="aside-card"><h2>Prepare an application</h2><p>Confirm this illustrative pathway against the current official prospectus and programme code.</p><ApplyLink type="programme" id={programme.id}/></div>
        </aside>
      </div>
    </>
  );
}
