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

          <h2>Fictional application practice</h2>
          <p>Free practice keeps your answers in the page. For optional test pairing, CourseCompass records a random session ID, a device label, a key digest and expiry information. A pairing lasts 10 minutes. A separate one-use approval covers selected fictional fields for up to 5 minutes. Real provider forms stay manual.</p>
          <p>Only test details are available to the helper. You can <a href="/applications/assistant?view=pair">cancel approvals or revoke sessions</a> and remove saved fictional examples in <a href="/applications/assistant">preparation tools</a>. Revocation stops future transfers. It cannot recall a value already copied.</p>
          <h2>Optional study plan sharing</h2>
          <p>Sharing requires a current adult profile, a saved plan, your separate confirmation and a code created by one signed-in reader. A code lasts 15 minutes. The recipient sees only the selected courses, institutions and any optional details you approve. The plan name, marks, application references, personal details, finances, notes and files stay private.</p>
          <p>CourseCompass keeps the selected copy, account connections and consent record for your sharing history. Access expires after your chosen period or when revoked. Remove the original plan or profile to remove its shares. Closing either account removes the connection. You can <a href="/sharing/manage">revoke future access</a> even if your subscription ends. Any copies the recipient already saved remain with them.</p>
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

          <h2>Resource library contributions</h2>
          <p>When a library search finds nothing, we count selected subject and language topics in a 30-day report. The report stores daily totals without account identifiers or free-text searches.</p>
          <p>The adult contribution pilot stores publisher links, descriptions, private reports and editorial decisions against your account. Published entries show the resource and its publisher. Contribution points and reviewer feedback appear in your private contribution history.</p>
          <p>When you choose a study PDF, your browser converts it to greyscale page images. We receive those pages and the details you submit. The original PDF and filename stay on your device. We store a rebuilt copy privately for editorial review. If approved, anyone can view and download it. Please remove names, signatures, student numbers and other personal information from visible pages.</p>
          <p>Contributor withdrawals close public access immediately. Declined copies, contributor withdrawals and unpublished copies from deleted accounts enter the next cleanup cycle. Editor withdrawals have a 30-day recovery period. Published copies can remain available after account deletion. Withdraw your copy before deleting your account if you want it removed.</p>
          <p>You can withdraw your contribution and export your records from your account. Account deletion removes unpublished submissions and separates your account from the editorial history of published actions. Use the resource’s private report action to raise a copyright, privacy, accuracy or assessment concern.</p>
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
