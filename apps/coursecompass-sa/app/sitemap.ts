import type { MetadataRoute } from "next";
import { admissionRuleInstitutions } from "@/lib/admission-rules";
import { getPublishedContent } from "@/lib/managed-content";

// Replace the fallback by setting NEXT_PUBLIC_SITE_URL when the custom domain is live.
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://coursecompass.co.za"
).replace(/\/+$/, "");

const LAST_CONTENT_REVIEW = new Date("2026-07-12T00:00:00.000Z");

const publicRoutes = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/product", changeFrequency: "monthly", priority: 0.9 },
  { path: "/product/how-it-works", changeFrequency: "monthly", priority: 0.85 },
  { path: "/product/course-matching", changeFrequency: "monthly", priority: 0.85 },
  { path: "/product/aps-calculator", changeFrequency: "monthly", priority: 0.85 },
  { path: "/product/application-tracker", changeFrequency: "monthly", priority: 0.8 },
  { path: "/product/career-guidance", changeFrequency: "monthly", priority: 0.8 },
  { path: "/explore", changeFrequency: "weekly", priority: 0.9 },
  { path: "/courses", changeFrequency: "weekly", priority: 0.95 },
  { path: "/scholarships", changeFrequency: "weekly", priority: 0.85 },
  { path: "/deadlines", changeFrequency: "weekly", priority: 0.85 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.75 },
  { path: "/resources", changeFrequency: "weekly", priority: 0.8 },
  { path: "/guides", changeFrequency: "weekly", priority: 0.85 },
  { path: "/blog", changeFrequency: "weekly", priority: 0.8 },
  { path: "/blog/build-a-balanced-course-shortlist", changeFrequency: "monthly", priority: 0.7 },
  { path: "/blog/aps-is-not-the-whole-application", changeFrequency: "monthly", priority: 0.7 },
  { path: "/blog/prepare-for-first-year", changeFrequency: "monthly", priority: 0.7 },
  { path: "/blog/verify-a-bursary-opportunity", changeFrequency: "monthly", priority: 0.7 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.75 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/partners", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.65 },
  { path: "/login", changeFrequency: "yearly", priority: 0.4 },
  { path: "/signup", changeFrequency: "yearly", priority: 0.5 },
  { path: "/forgot-password", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/cookies", changeFrequency: "yearly", priority: 0.3 },
  { path: "/accessibility", changeFrequency: "yearly", priority: 0.3 },
  { path: "/aps-calculator", changeFrequency: "monthly", priority: 0.95 },
  { path: "/aps-methods", changeFrequency: "monthly", priority: 0.95 },
  { path: "/career-matcher", changeFrequency: "monthly", priority: 0.95 },
  { path: "/programmes", changeFrequency: "weekly", priority: 0.9 },
  {
    path: "/programmes/bsc-chemical-engineering",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  { path: "/careers", changeFrequency: "weekly", priority: 0.9 },
  {
    path: "/careers/chemical-engineer",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    path: "/careers/mining-engineer",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    path: "/careers/water-treatment-process-controller",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  { path: "/institutions", changeFrequency: "weekly", priority: 0.85 },
  { path: "/corrections", changeFrequency: "yearly", priority: 0.4 },
  {
    path: "/institutions/university-of-the-witwatersrand",
    changeFrequency: "monthly",
    priority: 0.75,
  },
  { path: "/bursaries", changeFrequency: "weekly", priority: 0.85 },
  { path: "/bursaries/engineering", changeFrequency: "weekly", priority: 0.75 },
  { path: "/learnerships", changeFrequency: "weekly", priority: 0.85 },
  { path: "/learnerships/mining", changeFrequency: "weekly", priority: 0.75 },
  {
    path: "/application-deadlines",
    changeFrequency: "weekly",
    priority: 0.85,
  },
  {
    path: "/guides/aps-calculator-south-africa",
    changeFrequency: "monthly",
    priority: 0.8,
  },
  {
    path: "/guides/mathematics-vs-mathematical-literacy",
    changeFrequency: "monthly",
    priority: 0.75,
  },
  {
    path: "/guides/how-to-become-a-mining-engineer",
    changeFrequency: "monthly",
    priority: 0.75,
  },
  {
    path: "/guides/how-to-become-a-water-treatment-process-controller",
    changeFrequency: "monthly",
    priority: 0.75,
  },
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const researchedInstitutionRoutes = admissionRuleInstitutions.map((institution) => ({
    path: `/institutions/${institution.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.75,
  }));

  const managedRecordTypes = ["institution", "programme", "aps_rule", "career", "bursary", "learnership", "deadline", "guide"];
  const managedRecords = (await Promise.all(managedRecordTypes.map((recordType) => getPublishedContent(recordType)))).flat();
  const managedRoutes = managedRecords.map((record) => ({
    path: `/catalogue/${record.recordType}/${record.slug}`,
    changeFrequency: "monthly" as const,
    priority: 0.65,
  }));
  const deduplicatedRoutes = Array.from(
    new Map([...publicRoutes, ...researchedInstitutionRoutes, ...managedRoutes].map((route) => [route.path, route])).values(),
  );

  return deduplicatedRoutes.map(({ path, changeFrequency, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified: LAST_CONTENT_REVIEW,
    changeFrequency,
    priority,
  }));
}
