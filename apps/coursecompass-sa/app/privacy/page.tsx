import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy — Draft",
  description:
    "Draft privacy information for CourseCompass SA guest and signed-in services.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span><span>Privacy</span>
          </nav>
          <span className="data-chip">Draft — legal review required</span>
          <h1>Privacy policy</h1>
          <p>Plain-language information about guest use, optional accounts and saved planning data.</p>
        </div>
      </section>

      <div className="section-shell article-layout">
        <article className="article-body"><h2>Private application preparation</h2><p>If you choose to prepare an application, CourseCompass stores your application profile encrypted and links it to your authenticated account. It can include legal names, contacts, schooling, optional identity details and guardian permission declarations. You can instead provide your identity number only on the official institution website. You can edit or delete this profile from <a href="/application-profile">My application profile</a>, export it with your account data, or delete your account. It remains stored until you delete it or your account.</p><p>Guided application records store preparation checklists, your reported progress and application references. The guided redirect does not send your profile or documents to institutions and does not submit an application. You enter and submit information on the provider’s website under its own terms. CourseCompass does not collect university passwords or one-time codes. For learners under 18, a parent or legal guardian must complete the permission section before saving a profile. Permission and identity details are self-reported and are not independently verified.</p>
          <div className="preview-notice" role="note">
            <strong>Draft — legal review required.</strong>
            <span>This notice describes the current product, but it has not yet been reviewed as a final POPIA policy.</span>
          </div>

          <h2>The short version</h2>
          <p>
            You can use the public guidance tools as a guest. Subject marks and
            matcher answers entered in guest mode stay in the active page and
            are not saved to a CourseCompass account or database. If you choose
            to sign in with ChatGPT, CourseCompass creates an account and lets
            you save academic profiles, favourites and application-planning
            records in its database. We do not receive your ChatGPT password.
          </p>

          <h2>Guest mode</h2>
          <p>
            Guest calculations use the subjects, marks, examination stage and
            preferences you enter to produce APS explanations and pathway
            suggestions. Those inputs are held only for the active page and are
            not persisted by CourseCompass. Leaving or refreshing the page
            clears that working calculation. Learner marks are not sent in
            analytics events.
          </p>

          <h2>Optional signed-in account</h2>
          <p>
            Signing in is optional. Authentication is provided through Sign in
            with ChatGPT. CourseCompass receives the email address and display
            name supplied by that sign-in service, then stores them with an
            internal account identifier, role, account status and login dates.
            CourseCompass does not receive or store your ChatGPT password.
          </p>
          <p>When you choose to use the dashboard, CourseCompass may store:</p>
          <ul>
            <li>academic profiles, including grade, examination stage, subjects, marks, interests and preferences;</li>
            <li>favourite careers, programmes, institutions or other supported records;</li>
            <li>application-planning records, including status, checklist items, notes and an application number if you add one;</li>
            <li>data-correction reports and supporting official-source links that you choose to submit;</li>
            <li>timestamps and technical identifiers needed to organise and secure those records.</li>
          </ul>

          <h2>Administration and access</h2>
          <p>
            Accounts have role-based access. Learners and other planning users
            can access their own dashboard records. Authorised editors and
            administrators can manage catalogue and verification content;
            administrators can also manage user roles and account status.
            Administrative actions are recorded in audit logs for accountability.
          </p>

          <h2>What CourseCompass does not ask you to upload</h2>
          <ul>
            <li>No identity document, report card or application document uploads.</li>
            <li>No payment-card details.</li>
            <li>No ChatGPT password.</li>
            <li>No learner marks or matcher answers in analytics events.</li>
          </ul>
          <p>
            Do not put identity numbers, medical information or other sensitive
            information into free-text labels or application notes.
          </p>

          <h2>Export and deletion</h2>
          <p>
            A signed-in user can download a JSON export of their account,
            academic profiles, favourites and application records. The
            dashboard also provides an account-deletion control that deletes
            the account and its linked profiles, favourites and application
            records after explicit confirmation. Security and audit records may
            be retained separately where needed to protect the service or meet
            legal obligations; a final retention schedule still requires legal review.
          </p>

          <h2>Retention, sharing and safeguards</h2>
          <p>
            Saved dashboard records remain available until you delete them or
            the service removes them under a future retention policy. Data is
            stored in the CourseCompass database used by the hosted service. We
            do not sell learner profiles. A production policy must document any
            service providers, cross-border processing, retention periods,
            security safeguards and lawful bases after legal review.
          </p>

          <h2>Children and learner support</h2>
          <p>
            CourseCompass is designed for learners, including some people under
            18. The appropriate consent, guardian involvement and child-data
            safeguards must be confirmed through legal review before this draft
            is treated as a final public policy. Learners should ask a trusted
            adult for help before saving information they do not understand.
          </p>

          <h2>Questions and complaints</h2>
          <p>
            A formal privacy contact and complaints process must be added before
            production release. South African users may consult the Information
            Regulator&apos;s official channels for general information about POPIA
            rights. This draft intentionally does not invent contact details.
          </p>
        </article>

        <aside className="article-aside">
          <div className="aside-card">
            <h2>Your choice</h2>
            <p>Explore as a guest, or sign in only when you want to save and manage a plan.</p>
          </div>
          <div className="aside-card">
            <h2>Your controls</h2>
            <p>Signed-in users can export their saved data or delete their account from the dashboard.</p>
          </div>
          <div className="aside-card">
            <h2>Related reading</h2>
            <p><Link className="text-link" href="/terms">Terms of use <span aria-hidden="true">→</span></Link></p>
            <p><Link className="text-link" href="/disclaimer">Guidance disclaimer <span aria-hidden="true">→</span></Link></p>
          </div>
        </aside>
      </div>
    </>
  );
}
