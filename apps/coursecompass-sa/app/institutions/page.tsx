import Link from "next/link";
import { getPublishedOfferings } from "@/lib/catalogue/server";
import type { Metadata } from "next";
import { admissionRuleInstitutions } from "@/lib/admission-rules";
import { institutions } from "@/lib/coursecompass";
import { contentTags, contentText, getPublishedContent } from "@/lib/managed-content";
import { DirectoryExplorer } from "../components/DirectoryExplorer";

export const metadata: Metadata = { alternates: { canonical: "/institutions" },
  title: "South African institution explorer",
  description: "Browse researched South African universities, TVET policy routes and administrator-verified institution records.",
};

export default async function InstitutionsPage() {
  const [managedRecords, published] = await Promise.all([getPublishedContent("institution"),getPublishedOfferings().catch(()=>null)]);
  const coverage = (id:string) => published ? published.filter(o=>o.institutionId===id).length+" published offerings" : "Course count unavailable";
  const provinceById: Record<string, string> = { wits: "Gauteng", up: "Gauteng", uj: "Gauteng", uct: "Western Cape", stellenbosch: "Western Cape", nwu: "North West", ufs: "Free State", ukzn: "KwaZulu-Natal", unisa: "National / distance", "nelson-mandela": "Eastern Cape", rhodes: "Eastern Cape", tut: "Gauteng", cut: "Free State", cput: "Western Cape", "tvet-national": "National" };
  const researchedIds = new Set(admissionRuleInstitutions.map((item) => item.id));
  const researchedItems = admissionRuleInstitutions.map((institution) => {
    const verifiedCount = institution.rules.filter((rule) => rule.confidence === "verified").length;
    return {
      href: `/institutions/${institution.slug}`,
      title: institution.name,
      kicker: `${institution.abbreviation} · researched score system`,
      description: institution.rules.map((rule) => rule.summary).join(" "),
      tags: [coverage(institution.id),provinceById[institution.id] ?? "South Africa", ...institution.rules.map((rule) => rule.scoreName)],
      primaryFilter: provinceById[institution.id] ?? "South Africa",
      secondaryFilter: verifiedCount ? "official method researched" : "pending formula verification",
      dataLabel: verifiedCount ? `${verifiedCount} official method${verifiedCount === 1 ? "" : "s"} verified` : "Pending formula verification",
    };
  });
  const catalogueOnlyItems = institutions.filter((institution) => !researchedIds.has(institution.id)).map((institution) => ({
    href: `/institutions/${institution.slug}`,
    title: institution.name,
    kicker: institution.type.replaceAll("_", " "),
    description: institution.isPlaceholder ? "A provider category reserved for an accredited provider that still needs to be selected." : `${institution.abbreviation} is included in the wider catalogue while its current admissions method awaits official verification.`,
    tags: [coverage(institution.id),...institution.provinces, ...institution.routes],
    primaryFilter: institution.provinces[0] ?? "National",
    secondaryFilter: "catalogue — research pending",
    dataLabel: "Research pending",
  }));
  const managedItems = managedRecords.map((record) => ({
    href: `/catalogue/institution/${record.slug}`,
    title: record.title,
    kicker: `${contentText(record.payload, "abbreviation", "Institution")} · managed catalogue`,
    description: contentText(record.payload, "summary", "A source-verified institution record maintained through the CourseCompass administration workflow."),
    tags: contentTags(record.payload),
    primaryFilter: contentText(record.payload, "province", "South Africa"),
    secondaryFilter: contentText(record.payload, "institutionType", "verified institution"),
    dataLabel: `Verified · ${record.academicYear}`,
  }));
  const items = [...researchedItems, ...managedItems, ...catalogueOnlyItems];

  return (
    <>
      <section className="page-hero">
        <div className="section-shell page-hero-grid">
          <div>
            <span className="section-number">INSTITUTION DIRECTORY</span>
            <h1>University, TVET and training routes in <em>one view.</em></h1>
          </div>
          <p>A source-linked research catalogue that combines institution scoring methods with records published through the protected editorial workflow.</p>
        </div>
      </section>
      <section className="section-shell content-section">
        <div className="preview-notice">
          <strong>Catalogue status</strong>
          <span>{items.length} directory entries, including research and provider categories. A listing alone does not confirm an intake. <Link prefetch={false} href="/courses">Browse published programmes</Link>.</span>
        </div>
        <div style={{ marginTop: "2rem" }}>
          <DirectoryExplorer
            emptyMessage="Try searching by abbreviation, province or institution type."
            items={items}
            primaryLabel="Province"
            searchLabel="Search institutions"
            searchPlaceholder="Try Northern Cape, Wits or TVET"
            secondaryLabel="Data status"
          />
        </div>
      </section>
    </>
  );
}
