import type { Metadata } from "next";
import { institutions, programmes } from "@/lib/coursecompass";
import { contentTags, contentText, getPublishedContent } from "@/lib/managed-content";
import { DirectoryExplorer } from "../components/DirectoryExplorer";

export const metadata: Metadata = {
  title: "Programme and study pathway explorer",
  description: "Compare demonstration university, diploma, TVET and occupational pathways with transparent data status.",
};

export default async function ProgrammesPage() {
  const managedRecords = await getPublishedContent("programme");
  const exploratoryItems = programmes.map((programme) => {
    const institution = institutions.find((item) => item.id === programme.institutionId);
    return {
      href: `/programmes/${programme.slug}`,
      title: programme.name,
      kicker: institution?.name ?? "Provider to confirm",
      description: programme.thresholdNotice,
      tags: [programme.route, programme.qualificationType, ...programme.fieldTags.slice(0, 1)],
      primaryFilter: programme.route,
      secondaryFilter: programme.qualificationType,
      dataLabel: "Demonstration — pending verification",
    };
  });
  const managedItems = managedRecords.map((record) => ({
    href: `/catalogue/programme/${record.slug}`,
    title: record.title,
    kicker: contentText(record.payload, "institution", "Verified provider"),
    description: contentText(record.payload, "summary", "A source-verified programme record maintained by CourseCompass editors."),
    tags: contentTags(record.payload),
    primaryFilter: contentText(record.payload, "route", "university"),
    secondaryFilter: contentText(record.payload, "qualificationType", "programme"),
    dataLabel: `Verified · ${record.academicYear}`,
  }));
  const items = [...managedItems, ...exploratoryItems];

  return (
    <>
      <section className="page-hero">
        <div className="section-shell page-hero-grid">
          <div>
            <span className="section-number">PROGRAMME EXPLORER</span>
            <h1>Compare the route, not just <em>the title.</em></h1>
          </div>
          <p>Explore verified managed records alongside clearly labelled degree, diploma, TVET, occupational and apprenticeship examples.</p>
        </div>
      </section>
      <section className="section-shell content-section">
        <div className="preview-notice">
          <strong>Mixed data status</strong>
          <span>Administrator-published records carry a verified year and source. Exploratory examples remain clearly labelled and must be confirmed with the provider.</span>
        </div>
        <div style={{ marginTop: "2rem" }}>
          <DirectoryExplorer
            emptyMessage="Try a different field or clear the route filters."
            items={items}
            primaryLabel="Study route"
            searchLabel="Search pathways"
            searchPlaceholder="Try engineering, water or artisan"
            secondaryLabel="Qualification type"
          />
        </div>
      </section>
    </>
  );
}
