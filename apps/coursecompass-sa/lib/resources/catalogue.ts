import { z } from "zod";
import release from "./release.json";

export const resourceCollectionSchema = z.enum([
  "past-papers", "study-guides", "prospectuses", "funding",
  "applications", "careers-and-trades", "parents-and-educators", "sources-and-methods",
]);

export type ResourceCollection = z.infer<typeof resourceCollectionSchema>;

export const resourceCollections: Record<ResourceCollection, string> = {
  "past-papers": "Past papers & memos",
  "study-guides": "Study guides & textbooks",
  prospectuses: "Prospectuses & admissions",
  funding: "Funding & student finance",
  applications: "Applications & student life",
  "careers-and-trades": "Careers, TVET & trades",
  "parents-and-educators": "Parents, teachers & counsellors",
  "sources-and-methods": "Data sources & calculations",
};

const accessSchema = z.enum(["publisher-page", "publisher-pdf", "institution", "community-pdf", "coursecompass"]);

export const resourceAccessLabels: Record<z.infer<typeof accessSchema>, string> = {
  "publisher-page": "Publisher website",
  "publisher-pdf": "Publisher-hosted PDF",
  institution: "Institution access",
  coursecompass: "CourseCompass guide",
  "community-pdf": "Community PDF",
};

const httpsLink = z.string().refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password;
}, "Expected a public HTTPS source URL");

const sourceLink = z.union([httpsLink, z.string().regex(/^\/[a-z0-9]+(?:[a-z0-9/-]*[a-z0-9])?$/)]);

const assetSchema = z.object({
  title: z.string().min(1),
  url: httpsLink,
  downloadUrl: httpsLink.optional(),
  language: z.string().min(1).optional(),
  sizeBytes: z.number().int().positive().optional(),
});

export const resourceIdSchema = z.string().max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const resourceTypeSchema = z.enum([
  "Past paper set", "Past paper collection", "Practice assessment", "Workbook",
  "Textbook", "Study guide", "Prospectus", "Admissions guide", "Funding guide",
  "Funding reference", "Application guide", "Career reference", "Checklist",
  "Institution access guide", "Methodology", "Curriculum",
]);

export const resourceSchema = z.object({
  id: resourceIdSchema,
  collection: resourceCollectionSchema,
  type: resourceTypeSchema,
  title: z.string().min(1),
  summary: z.string().min(1),
  publisher: z.string().min(1),
  sourceUrl: sourceLink,
  checkedOn: z.iso.date(),
  access: accessSchema,
  communityReviewed: z.boolean().optional(),
  reviewEvidenceUrl: httpsLink.optional(),
  year: z.number().int().min(1900).optional(),
  archived: z.boolean().optional(),
  levels: z.array(z.string()).optional(),
  institution: z.string().optional(),
  provinces: z.array(z.string().min(1)).optional(),
  editorialImport: z.boolean().optional(),
  subject: z.string().optional(),
  session: z.string().optional(),
  languages: z.array(z.string()).optional(),
  keywords: z.array(z.string()).optional(),
  assets: z.array(assetSchema).min(1).optional(),
  checklist: z.array(z.string().min(1)).min(1).optional(),
}).superRefine((resource, ctx) => {
  if ((resource.access === "publisher-pdf") !== Boolean(resource.assets)) {
    ctx.addIssue({ code: "custom", path: ["assets"], message: "Publisher PDF records require their verified assets." });
  }
  if ((resource.access === "coursecompass") !== Boolean(resource.checklist)) {
    ctx.addIssue({ code: "custom", path: ["checklist"], message: "CourseCompass guides require their original checklist." });
  }
});

export type Resource = z.infer<typeof resourceSchema>;

export const resources = z.array(resourceSchema).parse(release);
const resourcesById = new Map(resources.map((resource) => [resource.id, resource]));
export const getResource = (id: string) => resourcesById.get(id);

export function resourceFormats(resource: Resource): string[] {
  if (resource.access === "community-pdf" || resource.access === "coursecompass") return ["PDF", "Online"];
  return resource.assets ? ["PDF"] : ["Online"];
}
