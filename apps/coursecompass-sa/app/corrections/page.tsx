import type { Metadata } from "next";
import Link from "next/link";
import { chatGPTSignInPath, getChatGPTUser } from "../chatgpt-auth";
import { CorrectionForm } from "./CorrectionForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Report a data correction",
  description: "Send a source-supported CourseCompass data correction to the protected editorial review queue.",
};

export default async function CorrectionsPage() {
  const user = await getChatGPTUser();
  return (
    <>
      <section className="content-hero">
        <div className="section-shell">
          <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>Data correction</span></nav>
          <span className="section-number">COMMUNITY DATA REVIEW</span>
          <h1>Found something that needs checking?</h1>
          <p>Point the editorial team to the record and, where possible, an official institutional source.</p>
        </div>
      </section>
      <section className="section-shell content-section correction-shell">
        <div className="preview-notice"><strong>Every report is reviewed</strong><span>A correction request does not change published information automatically. An editor must verify the official source first.</span></div>
        {user ? <CorrectionForm /> : <div className="dashboard-panel"><h2>Sign in to submit a correction</h2><p>Requiring a verified account protects the editorial queue from automated submissions. Public research and calculators remain guest-accessible.</p><Link className="button button-primary" href={chatGPTSignInPath("/corrections")}>Sign in with ChatGPT</Link></div>}
      </section>
    </>
  );
}
