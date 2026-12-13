import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { contentText, getPublishedContentRecord } from "@/lib/managed-content";

export const dynamic = "force-dynamic";

interface PageProps { params: Promise<{ recordType: string; slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { recordType, slug } = await params;
  const record = await getPublishedContentRecord(recordType, slug);
  if (!record) return { title: "Catalogue record not found" };
  return { title: record.title, description: contentText(record.payload, "summary", `Verified CourseCompass ${recordType.replaceAll("_", " ")} record.`) };
}

function displayValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(displayValue).join(" · ");
  return JSON.stringify(value);
}

export default async function ManagedCatalogueRecordPage({ params }: PageProps) {
  const { recordType, slug } = await params;
  const record = await getPublishedContentRecord(recordType, slug);
  if (!record) notFound();
  if (recordType === "deadline") redirect("/application-deadlines");
  if (record.payload.fundingVersion === 1) redirect(`/bursaries/${encodeURIComponent(record.id)}`);
  if (record.payload.catalogueVersion === 1) redirect(`/courses/${encodeURIComponent(record.id)}`);
  const summary = contentText(record.payload, "summary", "This record was published through the CourseCompass verification workflow.");
  const details = Object.entries(record.payload).filter(([key, value]) => key !== "summary" && value !== null && value !== "" && value !== undefined);
  return (
    <>
      <section className="content-hero"><div className="section-shell"><nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span>{recordType.replaceAll("_", " ")}</span></nav><span className="data-chip">Verified managed record · {record.academicYear}</span><h1>{record.title}</h1><p>{summary}</p></div></section>
      <div className="section-shell article-layout"><article className="article-body"><h2>Verified catalogue details</h2>{details.length ? <dl className="review-list">{details.map(([key, value]) => <div className="review-row" key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{displayValue(value)}</dd></div>)}</dl> : <p>No additional structured fields were published.</p>}<h2>Official source</h2><p><a className="text-link" href={record.sourceUrl} rel="noreferrer" target="_blank">{record.sourceTitle} ↗</a></p><p>{record.sourceOrganisation} · Academic year {record.academicYear} · Verified {new Date(record.lastVerifiedAt || record.updatedAt).toLocaleDateString("en-ZA")}</p></article><aside className="article-aside"><div className="aside-card"><h2>Data status</h2><p>This record appears publicly only because both the content and its attached official source passed the protected verification workflow.</p></div><div className="aside-card"><Link className="text-link" href="/corrections">Report a correction →</Link></div></aside></div>
    </>
  );
}
