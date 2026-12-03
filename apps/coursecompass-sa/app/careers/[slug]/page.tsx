import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { careers, institutions, programmes } from "@/lib/coursecompass";

interface CareerPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return careers.map((career) => ({ slug: career.slug }));
}

export async function generateMetadata({ params }: CareerPageProps): Promise<Metadata> {
  const { slug } = await params;
  const career = careers.find((item) => item.slug === slug);
  if (!career) return { title: "Career not found" };
  return { title: career.name, description: career.summary };
}

function routeLabel(route: string) {
  return route.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function CareerDetailPage({ params }: CareerPageProps) {
  const { slug } = await params;
  const career = careers.find((item) => item.slug === slug);
  if (!career) notFound();

  const relatedProgrammes = career.relatedProgrammeIds
    .map((id) => programmes.find((programme) => programme.id === id))
    .filter((programme) => programme !== undefined);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Occupation",
    name: career.name,
    description: career.summary,
    occupationalCategory: routeLabel(career.category),
  };

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} type="application/ld+json" />
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <Link href="/careers">Careers</Link><span aria-hidden="true">/</span>
            <span aria-current="page">{career.name}</span>
          </nav>
          <span className="section-number">{routeLabel(career.category)}</span>
          <h1>{career.name}</h1>
          <p>{career.summary}</p>
        </div>
      </section>

      <div className="section-shell article-layout">
        <article className="article-body">
          <div className="preview-notice">
            <strong>Pending review</strong>
            <span>This career guide is demonstration pathway content. Confirm accredited qualifications, registration and provider details with the relevant official body.</span>
          </div>

          <h2>What the work can involve</h2>
          <p>{career.summary} The day-to-day mix depends on the employer, seniority and sector, so use this page as a starting point for conversations and official research.</p>

          <h2>Where you could work</h2>
          <ul>{career.workEnvironments.map((environment) => <li key={environment}>{environment}</li>)}</ul>

          <h2>Helpful school subjects</h2>
          <p>These subjects can support the knowledge used in this field. A recommended mark below is an illustrative career signal, not an institution’s admission rule.</p>
          <div className="detail-grid">
            {career.relevantSubjects.map((subject) => (
              <div className="detail-card" key={subject.subjectId} style={{ minHeight: "auto" }}>
                <span className="card-kicker">Subject signal</span>
                <h3>{subject.label}</h3>
                <p>{subject.recommendedMark ? `Illustrative signal: ${subject.recommendedMark}% or above.` : "Useful background; exact entry rules vary by route."}</p>
              </div>
            ))}
          </div>

          <h2>More than one route in</h2>
          {career.qualificationRoutes.map((route) => (
            <div className="resource-card" key={`${route.route}-${route.description}`} style={{ minHeight: "auto", marginBottom: "0.8rem" }}>
              <span className="card-kicker">{routeLabel(route.route)}</span>
              <h3>{route.description}</h3>
            </div>
          ))}

          <h2>Related pathway examples</h2>
          <p>All examples below use demonstration thresholds pending annual verification.</p>
          <div className="resource-grid">
            {relatedProgrammes.map((programme) => {
              const institution = institutions.find((item) => item.id === programme.institutionId);
              return (
                <Link className="resource-card" href={`/programmes/${programme.slug}`} key={programme.id}>
                  <span className="card-kicker">{institution?.abbreviation ?? "Provider TBC"}</span>
                  <h3>{programme.name}</h3>
                  <span className="data-chip">Demonstration</span>
                </Link>
              );
            })}
          </div>
        </article>

        <aside className="article-aside" aria-label="Career summary">
          <div className="aside-card">
            <h2>Typical environments</h2>
            <ul className="tag-list">{career.workEnvironments.map((item) => <li className="meta-pill" key={item}>{item}</li>)}</ul>
          </div>
          <div className="aside-card">
            <h2>Useful skills</h2>
            <ul>{career.skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
          </div>
          <div className="aside-card">
            <h2>See your fit</h2>
            <p>Use your own subjects and interests to rank careers and study routes.</p>
            <Link className="button button-primary" href="/career-matcher" style={{ marginTop: "1rem" }}>Start the matcher ↗</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
