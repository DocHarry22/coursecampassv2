import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { admissionScoreRules, admissionSourceStatus, calculateAdmissionScore } from "@/lib/admission-rules";
import { summarizeRecordedMarks } from "@/lib/dashboard/recorded-marks";
import { calculateFundingGap } from "@/lib/funding/model";
import type { SubjectMark } from "@/lib/coursecompass";
import "../resources.css";

export const metadata: Metadata = {
  title: "How Course Compass calculations work",
  description: "Trace admission scores, course fit, funding status and dashboard figures to their inputs and published sources.",
  alternates: { canonical: "/resources/methodology" },
};

const example: SubjectMark[] = [
  { subjectId: "home-language", subjectName: "English Home Language", mark: 70 },
  { subjectId: "first-additional-language", subjectName: "Afrikaans First Additional Language", mark: 70 },
  { subjectId: "mathematics", mark: 70 },
  { subjectId: "physical-sciences", mark: 70 },
  { subjectId: "life-sciences", mark: 70 },
  { subjectId: "geography", mark: 70 },
  { subjectId: "life-orientation", mark: 70 },
];

const nwuExample = calculateAdmissionScore("nwu-aps-2027", example);
const marksExample = summarizeRecordedMarks([
  { subjectId: "mathematics", mark: 70 },
  { subjectId: "physical-sciences", mark: 0 },
  { subjectId: "life-sciences", mark: 80 },
]);
const gapExample = calculateFundingGap({ tuition: 6_000_000, accommodation: 3_000_000 }, [
  { component: "tuition", amountCents: 4_000_000, state: "confirmed" },
  { component: "accommodation", amountCents: 300_000, state: "pending" },
]);
const rand = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 });

export default function MethodologyPage() {
  return <div className="data-guide">
    <header className="resource-detail-head">
      <div className="section-shell resource-shell">
        <nav className="resource-breadcrumb" aria-label="Breadcrumb"><Link href="/resources">Resource library</Link><span aria-hidden="true">/</span><span aria-current="page">Calculations</span></nav>
        <h1>How Course Compass calculations work</h1>
        <p>Follow the inputs, rules and sources behind admissions scores, funding checks and dashboard figures.</p>
      </div>
    </header>
    <div className="section-shell resource-shell data-guide-body">
      <nav className="data-guide-links" aria-label="Calculation topics">
        <a href="#admission-scores">Admission scores</a><a href="#course-fit">Course fit and fees</a>
        <a href="#funding">Funding</a><a href="#dashboard">Dashboard figures</a>
        <Link href="/resources/sources">Source register</Link>
      </nav>

      <section id="admission-scores" className="data-guide-section">
        <h2>Admission scores</h2>
        <p>Institution methods use eligible percentages from 0 to 100. Each rule controls subject selection, compulsory subjects, point bands or weights, and the treatment of Life Orientation. A blank result is missing. A supplied zero is a mark.</p>
        <p id="general-aps" className="data-guide-anchor">The general Course Compass estimate uses demonstration bands and the configured subject limit. It lets you explore marks and subject choices. Use the institution and intake method for a course comparison.</p>
        <div className="data-worked-example">
          <h3>Worked example using the NWU 2027 method</h3>
          <p>These are example marks. The calculation below runs through the same admission score function used by the app.</p>
          <table>
            <thead><tr><th scope="col">Subject</th><th scope="col">Mark</th><th scope="col">Points counted</th></tr></thead>
            <tbody>{nwuExample.breakdown.map((item) => <tr key={item.subjectId}><th scope="row">{item.subjectName}</th><td>{item.mark}%</td><td>{item.included ? item.points : "Excluded"}</td></tr>)}</tbody>
            <tfoot><tr><th colSpan={2} scope="row">NWU APS</th><td>{nwuExample.score}</td></tr></tfoot>
          </table>
          <p>Two languages, Mathematics and three other subjects each contribute six points. Life Orientation is excluded. NWU’s approved policy specifies the compulsory subjects. Its prospectus describes the six best subjects.</p>
          <div className="data-guide-links">
            <a href={nwuExample.rule.source.url} target="_blank" rel="noreferrer">NWU admissions policy · Appendix 2 <ExternalLink size={15} aria-hidden="true" /></a>
            <Link href="/resources/nwu-undergraduate-prospectus-2027">2027 NWU prospectus</Link>
            <Link href="/aps-calculator">Try the APS calculator</Link>
          </div>
        </div>
        <h3>Institution rules in use</h3>
        <div className="data-source-grid">
          {admissionScoreRules.map((rule) => <article id={rule.id} className="resource-detail-panel data-guide-anchor" key={rule.id}>
            <p className="data-source-category">{rule.abbreviation} · {rule.confidence === "pending_verification" ? "Pending confirmation" : admissionSourceStatus(rule.source) === "review_due" ? "Review due" : "Source checked"}</p>
            <h3>{rule.scoreName}</h3>
            <p>{rule.summary}</p>
            {rule.notes.length ? <ul>{rule.notes.map((note) => <li key={note}>{note}</li>)}</ul> : null}
            <p className="resource-card-meta">
              Rule {rule.id} · {rule.source.academicYear ? `Applicable year ${rule.source.academicYear} · ` : ""}Checked <time dateTime={rule.source.lastVerifiedAt}>{rule.source.lastVerifiedAt}</time>
            </p>
            <div className="data-guide-links"><a href={rule.source.url} target="_blank" rel="noreferrer">{rule.source.title} <ExternalLink size={15} aria-hidden="true" /></a></div>
            <p>{rule.source.pageOrSection}</p>
          </article>)}
        </div>
      </section>

      <section id="course-fit" className="data-guide-section">
        <h2>Course fit and fees</h2>
        <p>The checker loads the rule and requirements stored for the selected programme, campus and intake. It uses the highest mark among accepted subject alternatives. It checks the admission score, subject minimums, recognised languages and school qualification or bachelor’s-entry condition where required.</p>
        <p>Missing marks, a qualification outside the rule’s scope or a source due for review can leave the comparison incomplete. A recorded minimum that is met is an academic comparison. The institution makes the admission decision and may apply capacity limits, ranking or additional selection.</p>
        <p>Course pages show published fee evidence with its scope and year. A separate planning range uses the assumptions shown on that course page. Where the amount has not been confirmed, the page directs you to request a quotation.</p>
        <div className="data-guide-links">
          <Link href="/courses/cc-nwu-potchefstroom-chemical-contact-2027#sources">Example course evidence</Link>
          <Link href="/resources/sources?group=courses">Find course sources</Link>
        </div>
      </section>

      <section id="funding" className="data-guide-section">
        <h2>Funding status and eligibility</h2>
        <p>The directory uses reviewed provider records. Each applicant route has its own date window and policy year. Date-only windows use South African calendar dates. If a closing time is recorded, the route closes at that time. An otherwise open route with a recorded closing date in the next seven calendar days is marked closing soon.</p>
        <p>A closing date by itself leaves the opening unconfirmed. A changed source or elapsed review interval can trigger review. The eligibility checker compares only recorded conditions, such as approved qualifications, institution, applicant group or published thresholds. It identifies known gaps and missing information for the provider to confirm.</p>
        <div className="data-guide-links">
          <Link href="/bursaries/cc-funding-nsfas-bursary#funding-sources">Example funding evidence</Link>
          <Link href="/resources/sources?group=funding">Find funding sources</Link>
        </div>
        <h3 id="funding-gap" className="data-guide-anchor">Funding gap</h3>
        <p>The planner adds annual costs in cents and subtracts confirmed funding allocated to each cost component. It limits each allocation to the cost still uncovered and to any recorded shared or component cap. Pending awards and loan quotes are tracked separately. Multiply monthly costs by the actual number of paid months. Enter a zero only when a charge does not apply. Missing charges keep the subtotal incomplete. With uncertain co-funding terms the planner holds conflicting awards aside. Residence funding needs a confirmed place and funder recognition.</p>
        <p className="data-example-line">Illustrative year with R60,000 tuition and ten months of rent at R3,000. {rand.format(gapExample.costCents / 100)} costs less {rand.format(gapExample.confirmedCents / 100)} confirmed funding leaves <strong>{rand.format(gapExample.shortfallCents / 100)}</strong> to cover.</p>
        <Link className="data-guide-link" href="/funding/plan">Open the funding planner</Link>
      </section>

      <section id="dashboard" className="data-guide-section">
        <h2>Dashboard figures</h2>
        <dl className="data-metric-list">
          <div><dt>Saved choices</dt><dd>Number of programme and career favourites saved to your account.</dd></div>
          <div><dt>Profiles</dt><dd>Number of your current academic profiles. Archived profiles are excluded.</dd></div>
          <div><dt>Applications</dt><dd>Number of programmes in your application tracker, across all recorded stages. The tracker records your planning and updates.</dd></div>
          <div><dt>Saved resources</dt><dd>Number of library bookmarks in your account. You can remove a bookmark from the saved resources list.</dd></div>
          <div><dt>Published courses</dt><dd>Number of published offerings available to this dashboard. The province panel counts a distinct institution once per province where it has an offering in this catalogue.</dd></div>
        </dl>
        <h3 id="recorded-marks" className="data-guide-anchor">Latest saved marks</h3>
        <p>The dashboard uses the most recently updated current profile. The recorded average adds its valid saved marks, divides by the number of valid marks and rounds to the nearest whole percentage. Every saved mark has equal weight. The panel shows an empty state until there are marks to average.</p>
        <p className="data-example-line">Example with three recorded marks. (70 + 0 + 80) ÷ 3 gives a recorded average of <strong>{marksExample.average}%</strong>.</p>
        <div className="data-guide-links"><Link href="/dashboard">Open your dashboard</Link><Link href="/resources/saved">Open saved resources</Link></div>
      </section>
      <div className="data-guide-links"><Link href="/resources/sources">Review source dates and editions</Link><Link href="/corrections">Report a discrepancy</Link></div>
    </div>
  </div>;
}
