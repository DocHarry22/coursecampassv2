import type { Metadata } from "next";
import Link from "next/link";
import { chatGPTSignInPath, getChatGPTUser } from "../chatgpt-auth";
import { board } from "@/lib/deadlines/server";
import { catalogueAccess } from "@/lib/access/catalogue";
import { CorrectionForm } from "./CorrectionForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Report a data correction",
  description: "Send a source-supported CourseCompass data correction to the protected editorial review queue.",
};

export default async function CorrectionsPage({searchParams}:{searchParams:Promise<{deadline?:string}>}) {
  const {deadline}=await searchParams;
  const [user,access,record]=await Promise.all([getChatGPTUser(),catalogueAccess(),typeof deadline==="string" && deadline.length<=160
    ? board().then(b=>b.list.find(item=>item.id===deadline)).catch(()=>undefined) : undefined]);
  const back=record?"/corrections?deadline="+encodeURIComponent(record.id):"/corrections";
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
        {record && <p>Deadline · {record.title} · {record.applicant} · {record.intake}</p>}
        {access.simulation ? <p>Read-only preview. Exit preview to submit a correction.</p> : user ? <CorrectionForm deadline={record?{id:record.id,source:record.source}:undefined} /> : <div className="dashboard-panel"><h2>Sign in to submit a correction</h2><p>Requiring a verified account protects the editorial queue from automated submissions. Public research and calculators remain guest-accessible.</p><Link className="button button-primary" href={chatGPTSignInPath(back)}>Sign in with ChatGPT</Link></div>}
      </section>
    </>
  );
}
