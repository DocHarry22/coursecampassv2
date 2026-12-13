import { getPublishedOfferings } from "@/lib/catalogue/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ApplyLink } from "@/app/components/applications/ApplyLink";
import { notFound, permanentRedirect } from "next/navigation";
import {
  admissionRuleInstitutions,
  admissionSourceStatus,
  officialProgrammeRequirements,
} from "@/lib/admission-rules";
import { institutions, programmes } from "@/lib/coursecompass";
import { courseInstitutions } from "@/lib/courses/course-data";

interface InstitutionPageProps { params: Promise<{ slug: string }> }

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function findInstitution(slug: string) {
  const researched = admissionRuleInstitutions.find((item) => item.slug === slug || item.id === slug);
  const catalogue = institutions.find((item) => item.slug === slug || item.id === slug || item.id === researched?.id);
  return { researched, catalogue };
}

export function generateStaticParams() {
  return Array.from(new Set([...institutions.map((item) => item.slug), ...admissionRuleInstitutions.map((item) => item.slug), ...courseInstitutions.map((item) => item.slug)])).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: InstitutionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { researched, catalogue } = findInstitution(slug);
  const courseCatalogue = courseInstitutions.find((item) => item.slug === slug || item.id === slug);
  const name = researched?.name ?? catalogue?.name ?? courseCatalogue?.name;
  return name ? { title: name, description: `${name} admission score methods, official sources and study pathway examples.` } : { title: "Institution not found" };
}

export default async function InstitutionDetailPage({ params }: InstitutionPageProps) {
  const { slug } = await params;
  const { researched, catalogue } = findInstitution(slug);
  const published = (await getPublishedOfferings()).filter(item=>item.institutionId===(researched?.id??catalogue?.id??slug));
  const courseCatalogue = courseInstitutions.find((item) => item.slug === slug || item.id === slug);
  if (!researched && !catalogue && !courseCatalogue) notFound();
  if (!researched && !catalogue && courseCatalogue) {
    if (slug !== courseCatalogue.slug) permanentRedirect(`/institutions/${courseCatalogue.slug}`);
    return <><section className="content-hero"><div className="section-shell"><nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/institutions">Institutions</Link><span>/</span><span aria-current="page">{courseCatalogue.name}</span></nav><span className="section-number">COURSE CATALOGUE LISTING</span><h1>{courseCatalogue.name}</h1><p>{courseCatalogue.shortName} · {courseCatalogue.city}, {courseCatalogue.province}</p></div></section><div className="section-shell article-layout"><article className="article-body"><div className="preview-notice"><strong>Catalogue profile</strong><span>This development profile is based on the Course Compass mock catalogue and is not an institutional ranking or verified admissions source.</span></div><h2>Courses in Course Compass</h2><p>This example profile does not establish any current intake. Check the published catalogue separately.</p><Link className="button button-primary" href={`/courses?q=${encodeURIComponent(courseCatalogue.name)}`}>Browse listed courses</Link></article><aside className="article-aside"><div className="aside-card"><h2>Apply with guidance</h2><ApplyLink type="institution" id={courseCatalogue.id}/></div><div className="aside-card"><h2>Location</h2><p>{courseCatalogue.city}, {courseCatalogue.province}</p></div></aside></div></>;
  }
  const canonicalSlug = researched?.slug ?? catalogue!.slug;
  if (slug !== canonicalSlug) permanentRedirect(`/institutions/${canonicalSlug}`);
  const id = researched?.id ?? catalogue!.id;
  const name = researched?.name ?? catalogue!.name;
  const abbreviation = researched?.abbreviation ?? catalogue!.abbreviation;
  const listedProgrammes = programmes.filter((programme) => programme.institutionId === id);
  const officialProgrammes = officialProgrammeRequirements.filter((programme) => programme.institutionId === id);
  const verifiedRules = researched?.rules.filter((rule) => rule.confidence === "verified") ?? [];

  return (
    <>
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/institutions">Institutions</Link><span aria-hidden="true">/</span><span aria-current="page">{name}</span></nav>
          <span className="section-number">{researched ? "OFFICIAL ADMISSION METHOD RESEARCHED" : label(catalogue!.type)}</span>
          <h1>{name}</h1>
          <p>{abbreviation} · {researched ? `${researched.rules.length} score method${researched.rules.length === 1 ? "" : "s"} documented` : `${catalogue!.provinces.join(", ")} · ${catalogue!.routes.map(label).join(" and ")}`}</p>
        </div>
      </section>
      <div className="section-shell article-layout">
        <article className="article-body">
          {researched ? <div className="preview-notice"><strong>{verifiedRules.length ? "Verified formula research" : "Formula pending"}</strong><span>{verifiedRules.length ? `CourseCompass checked ${verifiedRules.length} method${verifiedRules.length === 1 ? "" : "s"} against official sources on 12 July 2026. Programme thresholds still require the named academic year and source.` : "The current institutional surface is linked, but the complete formula still needs explicit current-year confirmation."}</span></div> : <div className="preview-notice"><strong>Research pending</strong><span>This institution is in the catalogue, but CourseCompass has not yet attached a current official APS or selection formula.</span></div>}

          <h2>How the institution calculates admission scores</h2>
          {researched ? researched.rules.map((rule) => (
            <section className="resource-card" id={rule.id} key={rule.id} style={{ minHeight: "auto", marginBottom: "0.9rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}><span className="card-kicker">{rule.scoreName} · {rule.source.academicYear ?? "Policy"}</span><span className="data-chip">{rule.confidence !== "verified" ? "Pending verification" : admissionSourceStatus(rule.source) === "review_due" ? "Source review due" : "Source checked"}</span></div>
              <h3>{rule.summary}</h3>
              <div className="card-meta"><span className="meta-pill">{rule.maximumScore === null ? "No universal maximum" : `Maximum ${rule.maximumScore}${rule.maximumIsInferred ? " (inferred)" : ""}`}</span><span className="meta-pill">{rule.includeLifeOrientation ? "LO included or adjusted" : "LO excluded"}</span><span className="meta-pill">{rule.isGeneral ? "Institution method" : "Faculty method"}</span></div>
              <ul>{rule.notes.map((note) => <li key={note}>{note}</li>)}</ul>
              <a className="text-link" href={rule.source.url} rel="noreferrer" target="_blank">Read the official source ↗</a><span className="helper-text" style={{ marginTop: "0.5rem" }}>{rule.source.pageOrSection} · Last checked {rule.source.lastVerifiedAt}. Verify current requirements with the institution.</span>
            </section>
          )) : <p>No current official score formula is attached yet. This does not mean the institution has no programmes or requirements.</p>}

          <h2>Published programme catalogue</h2>{published.length>0 && <Link href={`/courses?institution=${id}`}>Browse {published.length} published offerings</Link>}{published.length ? <ul>{published.map((item) => <li key={item.id}><Link href={`/courses/${item.id}`}>{item.name}</Link> · {item.intakeYear} · {item.campus}</li>)}</ul> : <p>No intake-specific programme offerings are published for this institution yet. <Link href="/product/career-guidance#route-advice">Check other routes and official sources</Link></p>}<h2>Admission rule examples (outside the count)</h2>
          {officialProgrammes.length ? <div className="resource-grid">{officialProgrammes.map((programme) => <article className="resource-card" key={programme.id}><span className="card-kicker">{programme.academicYear} · {label(programme.thresholdMeaning)}</span><h3>{programme.programmeName}</h3><p>{programme.minimumScore === null ? "No single score threshold." : `${programme.minimumScore} using ${researched?.rules.find((rule) => rule.id === programme.scoreRuleId)?.scoreName ?? programme.scoreRuleId}`}</p><ul>{programme.subjectRequirements.map((requirement) => <li key={requirement.label}>{requirement.label}: {requirement.minimumMark}%</li>)}</ul><a className="text-link" href={programme.source.url} rel="noreferrer" target="_blank">Programme source ↗</a></article>)}</div> : <p>No current official programme example has been structured for this profile yet.</p>}

          {listedProgrammes.length ? <><h2>Exploratory pathway records</h2><p>These catalogue examples remain separate from the official programme records above.</p><div className="resource-grid">{listedProgrammes.map((programme) => <Link className="resource-card" href={`/programmes/${programme.slug}`} key={programme.id}><span className="card-kicker">{label(programme.qualificationType)}</span><h3>{programme.name}</h3><span className="data-chip">Demonstration</span></Link>)}</div></> : null}

          <h2>How to verify before applying</h2>
          <ol><li>Use the official source for the exact academic year shown.</li><li>Check the programme, faculty, campus and qualification code.</li><li>Keep the general score separate from subject minimums and selection bands.</li><li>Confirm any ambiguity directly with the institution before applying.</li></ol>
        </article>
        <aside className="article-aside" aria-label="Institution summary">
          <div className="aside-card"><h2>Prepare your application</h2><p>Complete your private profile and follow the official application route. Check the current intake on the provider’s website.</p><ApplyLink type="institution" id={id}/></div>
          <div className="aside-card"><h2>Data status</h2><p>{verifiedRules.length ? `${verifiedRules.length} official method${verifiedRules.length === 1 ? "" : "s"} verified; reviewed 12 July 2026.` : "Current score formula still pending verification."}</p></div>
          {catalogue ? <div className="aside-card"><h2>Study routes</h2><ul className="tag-list">{[...new Set(catalogue.routes)].map((route) => <li className="meta-pill" key={route}>{label(route)}</li>)}</ul></div> : null}
          <div className="aside-card"><h2>Calculate your scores</h2><p>Apply every compatible researched method to one private subject profile.</p><Link className="button button-primary" href="/aps-calculator" style={{ marginTop: "1rem" }}>Open calculator ↗</Link></div>
        </aside>
      </div>
    </>
  );
}
