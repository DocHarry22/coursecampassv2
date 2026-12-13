import Link from "next/link";
import type { Metadata } from "next";
import { careers } from "@/lib/coursecompass";
import { contentTags, contentText, getPublishedContent } from "@/lib/managed-content";
import { DirectoryExplorer } from "../components/DirectoryExplorer";

export const metadata: Metadata = { alternates: { canonical: "/careers" },
  title: "Engineering, science and technical careers",
  description: "Explore practical career routes across engineering, science, computing, mining, water and artisan trades.",
};

export default async function CareersPage() {
  const managedRecords = await getPublishedContent("career");
  const exploratoryItems = careers.map((career) => ({
    href: `/careers/${career.slug}`,
    title: career.name,
    kicker: career.category.replaceAll("_", " "),
    description: career.summary,
    tags: [...career.interestTags, ...career.workEnvironments.slice(0, 1)],
    primaryFilter: career.category,
    secondaryFilter: career.qualificationRoutes[0]?.route ?? "route_to_confirm",
    dataLabel: "Pathway content pending review",
  }));
  const managedItems = managedRecords.map((record) => ({
    href: `/catalogue/career/${record.slug}`,
    title: record.title,
    kicker: contentText(record.payload, "category", "Verified career guide"),
    description: contentText(record.payload, "summary", "A source-verified career record maintained by CourseCompass editors."),
    tags: contentTags(record.payload),
    primaryFilter: contentText(record.payload, "category", "career"),
    secondaryFilter: contentText(record.payload, "route", "multiple routes"),
    dataLabel: `Verified · ${record.academicYear}`,
  }));
  const items = [...managedItems, ...exploratoryItems];

  return (
    <>
      <section className="page-hero">
        <div className="section-shell page-hero-grid">
          <div>
            <span className="section-number">CAREER DIRECTORY</span>
            <h1>Work that turns curiosity into <em>real-world impact.</em></h1>
          </div>
          <p>Browse roles by field and route. Each guide includes helpful subjects, work settings and more than one way to enter the field.</p>
        </div>
      </section>
      <section className="section-shell content-section">
        <div className="preview-notice">
          <strong>Career examples</strong>
          <span>Career pathway content is editorial guidance pending occupational and provider review. Confirm accredited routes with the relevant official body. <Link href="/product/career-guidance#route-advice">Match an interest to published routes</Link></span>
        </div>
        <div style={{ marginTop: "2rem" }}>
          <DirectoryExplorer
            emptyMessage="Try a broader keyword or choose All for one of the filters."
            items={items}
            primaryLabel="Career field"
            searchLabel="Search careers"
            searchPlaceholder="Try water, machines or software"
            secondaryLabel="Example route"
          />
        </div>
      </section>
    </>
  );
}
