import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use — Draft",
  description: "Draft terms for using CourseCompass SA as a guest or signed-in user.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span><span>Terms</span>
          </nav>
          <span className="data-chip">Draft — legal review required</span>
          <h1>Terms of use</h1>
          <p>The ground rules for using CourseCompass SA as an educational and career-planning tool.</p>
        </div>
      </section>

      <div className="section-shell article-layout">
        <article className="article-body">
          <div className="preview-notice" role="note">
            <strong>Draft — legal review required.</strong>
            <span>These terms describe the current product but are provisional and must be reviewed before production release.</span>
          </div>

          <h2>Using the platform</h2>
          <p>
            CourseCompass SA may be used to explore APS calculations, careers,
            programmes, institutions, training routes and application plans.
            Use the platform lawfully, enter only information you are permitted
            to use and do not attempt to disrupt, probe or misuse the service.
          </p>

          <h2>Guest use and optional accounts</h2>
          <p>
            The public guidance tools are available without an account. Inputs
            used in guest calculations stay in the active page and are not
            saved by CourseCompass. You may optionally sign in with ChatGPT to
            create a CourseCompass account and save academic profiles,
            favourites and application-planning records. CourseCompass does not
            receive your ChatGPT password.
          </p>

          <h2>Your account and saved records</h2>
          <p>
            You are responsible for keeping access to your sign-in account
            secure and for the accuracy and lawfulness of information you save.
            Do not use another person&apos;s identity, marks or application details
            without permission. The dashboard allows you to export your saved
            records and to request deletion of your CourseCompass account and
            its linked planning data.
          </p>

          <h2>Roles and administration</h2>
          <p>
            CourseCompass uses roles such as learner, parent, counsellor,
            editor and administrator. A role does not make someone an official
            representative of an institution. Editors and administrators may
            manage catalogue, verification and correction records;
            administrators may manage user roles and account status. Access may
            be suspended where needed to protect users or the service.
          </p>

          <h2>Guidance, not a decision</h2>
          <p>
            Results are educational guidance only. They are not an offer,
            admission decision, funding award, employment promise or guarantee
            of eligibility. Requirements can change, and a programme may apply
            selection criteria beyond the information displayed here.
          </p>

          <h2>Verified, demonstration and pending content</h2>
          <p>
            Check each record&apos;s source status and applicable study year. Any
            record marked demonstration or pending verification must not be
            treated as current official information. Before applying or making
            a financial decision, confirm requirements, availability, costs,
            deadlines and application steps with the institution, funder,
            SETA, training provider or employer through an official source.
          </p>

          <h2>Acceptable use</h2>
          <ul>
            <li>Do not submit malicious code or try to bypass security or role controls.</li>
            <li>Do not impersonate another person or misrepresent an admission, funding or application outcome.</li>
            <li>Do not place identity numbers, medical information or other sensitive information in free-text fields.</li>
            <li>Do not reproduce the platform in a way that suggests an institution endorses unverified information.</li>
            <li>Do not rely on CourseCompass as a substitute for professional, educational, legal or financial advice.</li>
          </ul>

          <h2>Availability and changes</h2>
          <p>
            Features, records and access may change, pause or be removed while
            the service is being developed. A reviewed version of these terms
            must define ownership, warranties, limitation of liability, dispute
            handling, governing law and formal contact details before public
            production use.
          </p>
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Before acting</h2>
            <p>Check the official source, the relevant study cycle and the exact programme or opportunity.</p>
          </div>
          <div className="aside-card">
            <h2>Account controls</h2>
            <p>Signing in is optional. Signed-in users can export their records or delete their account.</p>
          </div>
          <div className="aside-card">
            <h2>Related reading</h2>
            <p><Link className="text-link" href="/privacy">Privacy policy <span aria-hidden="true">→</span></Link></p>
            <p><Link className="text-link" href="/disclaimer">Full disclaimer <span aria-hidden="true">→</span></Link></p>
          </div>
        </aside>
      </div>
    </>
  );
}
