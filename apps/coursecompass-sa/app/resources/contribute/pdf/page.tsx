import Link from "next/link";
import { requireAppUser } from "@/lib/server-auth";
import { resourceContributionsEnabled } from "@/lib/resources/contributions";
import { uploadsEnabled } from "@/lib/resources/documents";
import { SharePages } from "./SharePages";
import "../../resources.css";
import "./pages.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Share a study PDF", robots: { index: false, follow: false } };

export default async function SharePdf() {
  await requireAppUser("/resources/contribute/pdf");
  return <section className="section-shell resource-shell resource-contribution-page share-pages">
    <nav className="resource-actions" aria-label="Resource contributions">
      <Link href="/resources/contribute" prefetch={false}>Other contributions</Link>
      <Link href="/resources/contributions" prefetch={false}>My contributions</Link>
    </nav>
    <h1>Share a study PDF</h1>
    <p>Share your own revision notes, workbook or practice questions. A useful new contribution can earn 10 points after editorial approval.</p>
    <p>For official exam papers and prospectuses, <Link href="/resources/contribute?kind=link" prefetch={false}>suggest the publisher’s link</Link>.</p>
    {uploadsEnabled() && resourceContributionsEnabled() ? <SharePages/> : <p role="status">PDF contributions are paused.</p>}
  </section>;
}
