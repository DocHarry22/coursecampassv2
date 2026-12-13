import type { Metadata } from "next";
import Link from "next/link";
import { admissionScoreRules, officialProgrammeRequirements } from "@/lib/admission-rules";
import { contentText, getPublishedContent } from "@/lib/managed-content";

export const metadata: Metadata = { alternates: { canonical: "/aps-methods" },
  title: "How South African universities calculate APS",
  description: "Compare official, source-linked APS, AP, FPS, Applicant Score and faculty selection methods for South African universities and TVET colleges.",
};

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default async function ApsMethodsPage() {
  const managedRules = await getPublishedContent("aps_rule");
  const verified = admissionScoreRules.filter((rule) => rule.confidence === "verified");
  const pending = admissionScoreRules.filter((rule) => rule.confidence === "pending_verification");
  return (
    <>
      <section className="page-hero">
        <div className="section-shell page-hero-grid">
          <div><span className="section-number">OFFICIAL-SOURCE RESEARCH · UPDATED 12 JULY 2026</span><h1>There is no single South African <em>APS formula.</em></h1></div>
          <p>Compare the method each institution actually publishes—from Wits’ special subject scales to UCT’s 600-point FPS and Stellenbosch Engineering’s 800-point selector.</p>
        </div>
      </section>
      <section className="section-shell content-section">
        <div className="preview-notice"><strong>Important distinction</strong><span>Minimum requirements make an application eligible for consideration; they rarely guarantee admission. Faculty selection, capacity, ranking and current final results still matter.</span></div>
        <p><Link className="text-link" href="/resources/methodology#admission-scores">See the worked APS calculation and applicable versions</Link></p>
        <div className="section-heading-row" style={{ marginTop: "4rem", marginBottom: "2rem" }}><div><span className="section-number">VERIFIED METHODS</span><h2>Score systems we can <em>show our work for.</em></h2></div><p>Every verified card names the academic year, official source and exact section used.</p></div>
        <div className="directory-grid">
          {verified.map((rule) => (
            <article className="directory-card" id={rule.id} key={rule.id}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.6rem" }}><span className="card-kicker">{rule.abbreviation} · {rule.source.academicYear ?? "Policy"}</span><span className="data-chip">Verified</span></div>
              <h2>{rule.scoreName}</h2><p>{rule.summary}</p>
              <div className="card-meta"><span className="meta-pill">{rule.maximumScore === null ? "No universal maximum" : `Maximum ${rule.maximumScore}${rule.maximumIsInferred ? " (inferred)" : ""}`}</span><span className="meta-pill">{rule.includeLifeOrientation ? "LO has a role" : "LO excluded"}</span><span className="meta-pill">{rule.isGeneral ? "General method" : "Faculty method"}</span></div>
              <details style={{ marginTop: "1rem" }}><summary><strong>Method notes</strong></summary><ul>{rule.notes.map((note) => <li key={note}>{note}</li>)}</ul></details>
              <a className="text-link" href={rule.source.url} rel="noreferrer" target="_blank" style={{ marginTop: "1rem" }}>Official source ↗</a>
              <span className="helper-text" style={{ marginTop: "0.5rem" }}>{rule.source.pageOrSection}</span>
            </article>
          ))}
        </div>

        {pending.length ? <><div className="section-heading-row" style={{ marginTop: "5rem", marginBottom: "2rem" }}><div><span className="section-number">PENDING CURRENT-YEAR CONFIRMATION</span><h2>Useful methods with <em>a provenance gap.</em></h2></div><p>These remain visible because the official current surface exists, but the full formula needs a newer explicit source.</p></div><div className="resource-grid">{pending.map((rule) => <article className="resource-card" key={rule.id}><span className="data-chip">Pending verification</span><h2>{rule.institutionName}: {rule.scoreName}</h2><p>{rule.summary}</p><ul>{rule.notes.map((note) => <li key={note}>{note}</li>)}</ul><a className="text-link" href={rule.source.url} rel="noreferrer" target="_blank">Current official surface ↗</a></article>)}</div></> : null}

        {managedRules.length ? <><div className="section-heading-row" style={{ marginTop: "5rem", marginBottom: "2rem" }}><div><span className="section-number">EDITORIAL APS RECORDS</span><h2>Additional rules through the <em>publication workflow.</em></h2></div><p>These records have verified official sources. A managed record is informational until its formula also passes an engine release and automated tests.</p></div><div className="resource-grid">{managedRules.map((record) => <article className="resource-card" key={record.id}><span className="data-chip">Verified source · {record.academicYear}</span><h2>{record.title}</h2><p>{contentText(record.payload, "summary", "A source-verified admission rule record.")}</p><Link className="text-link" href={`/catalogue/aps_rule/${record.slug}`}>View verified details →</Link></article>)}</div></> : null}

        <div className="section-heading-row" style={{ marginTop: "5rem", marginBottom: "2rem" }}><div><span className="section-number">REPRESENTATIVE 2026–2027 REQUIREMENTS</span><h2>Programme thresholds kept <em>separate from the formula.</em></h2></div><p>These examples make it possible to explain both the score and the subject-level gaps.</p></div>
        <div className="resource-grid">{officialProgrammeRequirements.map((programme) => <article className="resource-card" key={programme.id}><span className="card-kicker">{programme.institutionName} · {programme.academicYear}</span><h3>{programme.programmeName}</h3><p>{programme.minimumScore === null ? "No single numeric threshold published." : `${label(programme.thresholdMeaning)} score threshold: ${programme.minimumScore}`}</p><ul>{programme.subjectRequirements.map((requirement) => <li key={requirement.label}>{requirement.label}: {requirement.minimumMark}%</li>)}</ul><a className="text-link" href={programme.source.url} rel="noreferrer" target="_blank">Programme source ↗</a></article>)}</div>

        <div className="trust-card" style={{ marginTop: "5rem" }}><div><span className="section-number">USE YOUR OWN MARKS</span><h2>Calculate each method separately.</h2></div><p>The learner tool applies every compatible verified formula to the same subject profile and labels incomplete or faculty-only methods.</p><Link className="button button-primary" href="/aps-calculator">Open APS calculator ↗</Link></div>
      </section>
    </>
  );
}
