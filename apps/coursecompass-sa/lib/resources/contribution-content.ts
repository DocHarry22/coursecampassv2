import { z } from "zod";
import { resourceSchema, resources, type Resource } from "./catalogue";
import { correctionFieldSchema, type ContributionFields } from "./contribution-fields";

export class ContributionError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

function invalid(message: string): never {
  throw new ContributionError(422, "INVALID_CONTRIBUTION", message);
}

function cleanPublicLink(value: string) {
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port
    || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(url.hostname)
    || /\.(?:local|internal|localhost|test|invalid|example)$/i.test(url.hostname)
    || Array.from(url.searchParams.keys()).some((key) => /^(?:token|access[_-]?token|auth|password|passwd|key|api[_-]?key|sig(?:nature)?|session(?:id)?|code|x-amz-.*|x-goog-.*)$/i.test(key))) {
    return invalid("Use a public HTTPS publisher link without credentials, invitation codes or access tokens.");
  }
  return url;
}

export function sourceKey(value: string) {
  const url = new URL(value);
  url.hash = "";
  url.hostname = url.hostname.replace(/^www\./i, "");
  url.pathname = url.pathname.replace(/\/+$/, "") || "/";
  for (const key of Array.from(url.searchParams.keys())) {
    if (/^utm_/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  return url.href;
}

const seededSources = new Set(resources.flatMap(({ sourceUrl, assets }) => [
  sourceUrl, ...(assets ?? []).flatMap(({ url, downloadUrl }) => downloadUrl ? [url, downloadUrl] : [url]),
]).filter((url) => url.startsWith("https:")).map(sourceKey));

export const isSeededSource = (key: string) => seededSources.has(key);

export function validateDraftLinks(fields: ContributionFields) {
  if (fields.sourceUrl) cleanPublicLink(fields.sourceUrl);
  if (fields.kind === "correction" && fields.field === "sourceUrl" && fields.value) cleanPublicLink(fields.value);
}

const yearNow = () => new Date().getUTCFullYear();
const parseYear = (input: string) => z.string().regex(/^\d{4}$/).transform(Number)
  .pipe(z.number().int().min(1900).max(yearNow() + 5)).safeParse(input);

type Correction = { field: z.infer<typeof correctionFieldSchema>; value: string };

function validateCorrection({ field, value }: Correction) {
  if (field === "year" && !parseYear(value).success) return invalid("Enter a four-digit year for the edition or exam.");
  if (field === "sourceUrl") cleanPublicLink(value);
  const max = { title: 180, summary: 520, publisher: 160, year: 4, subject: 100,
    session: 80, institution: 160, level: 70, language: 100, sourceUrl: 1000 }[field];
  if (!value || value.length > max || (field === "summary" && value.length < 12)) {
    return invalid("Enter a complete replacement value within the field limit.");
  }
}

export function validateForSubmission(fields: ContributionFields) {
  validateDraftLinks(fields);
  switch (fields.kind) {
    case "link":
      if (!fields.title || !fields.collection || !fields.type || !fields.format || !fields.publisher
        || !fields.sourceUrl || (fields.summary?.length ?? 0) < 12) {
        return invalid("Provide a title, collection, type, access format, publisher, description and public source link.");
      }
      if (fields.year && !parseYear(fields.year).success) return invalid("Enter a four-digit year for the edition or exam.");
      return;
    case "correction":
      if (!fields.resourceId || !fields.field || !fields.value || !fields.sourceUrl) {
        return invalid("Choose a resource, a field to correct and a replacement value. Add a public link that supports the correction.");
      }
      validateCorrection({ field: fields.field, value: fields.value });
      return;
    case "request":
      if (!fields.title || !fields.collection || (fields.message?.length ?? 0) < 12) {
        return invalid("Name the resource you need, choose a collection and give a short description.");
      }
      return;
    case "report":
      if (!fields.resourceId || !fields.reason || (fields.message?.length ?? 0) < 12) {
        return invalid("Choose a resource and a reason, then describe the issue in at least 12 characters.");
      }
  }
}

export const publicationSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("link"), resource: resourceSchema }),
  z.object({ kind: z.literal("correction"), field: correctionFieldSchema, value: z.string(), checkedOn: z.iso.date(), evidenceUrl: z.url({ protocol: /^https$/ }) }),
  z.object({ kind: z.literal("hide") }),
]);
export type Publication = z.infer<typeof publicationSchema>;

export function buildPublication(id: string, fields: ContributionFields, checkedOn: string): Publication {
  validateForSubmission(fields);
  if (fields.kind === "link") {
    const { title, type, summary, collection, format, publisher, sourceUrl, year, session, subject, level, institution, language } = fields;
    const url = sourceUrl ? cleanPublicLink(sourceUrl).href : "";
    const resource = resourceSchema.parse({
      id, title, type, summary, collection, access: format, publisher, sourceUrl: url, checkedOn,
      communityReviewed: true,
      ...(year ? { year: Number(year) } : {}),
      institution: institution || undefined, subject: subject || undefined, session: session || undefined,
      levels: level ? [level] : undefined, languages: language ? [language] : undefined,
      assets: format === "publisher-pdf" ? [{ title, url, language: language || undefined }] : undefined,
    });
    return { kind: "link", resource };
  }
  if (fields.kind === "correction" && fields.field && fields.value && fields.sourceUrl) {
    return { kind: "correction", field: fields.field, value: fields.value, checkedOn, evidenceUrl: cleanPublicLink(fields.sourceUrl).href };
  }
  return invalid("A request or report needs a resolution through the review queue.");
}

export function applyResourceCorrection(resource: Resource, change: Extract<Publication, { kind: "correction" }>): Resource {
  const { field, value, checkedOn } = change;
  const sourceUrl = field === "sourceUrl" ? cleanPublicLink(value).href : undefined;
  const patch = field === "level" ? { levels: [value] }
    : field === "language" ? { languages: [value] }
    : field === "year" ? { year: Number(value) }
    : sourceUrl ? {
      sourceUrl,
      ...(resource.assets?.length === 1 && resource.sourceUrl === resource.assets[0].url
        ? { assets: [{ ...resource.assets[0], url: sourceUrl, downloadUrl: undefined }] } : {}),
    } : { [field]: value };
  return { ...resource, ...patch, checkedOn, communityReviewed: true, reviewEvidenceUrl: change.evidenceUrl };
}

export function isMaterialChange(resource: Resource, change: Extract<Publication, { kind: "correction" }>) {
  const { field, value } = change;
  if (resource.checklist && (field === "title" || field === "summary")) {
    return invalid("Title and description changes to the original CourseCompass PDF need a source edit.");
  }
  if (field === "sourceUrl") {
    if (!resource.sourceUrl.startsWith("https:")) return invalid("CourseCompass’s own document links are maintained in the source repository.");
    return sourceKey(resource.sourceUrl) !== sourceKey(value);
  }
  const previous = field === "level" ? resource.levels?.join(", ")
    : field === "language" ? resource.languages?.join(", ") : resource[field];
  return String(previous ?? "").trim().toLowerCase() !== value.toLowerCase();
}

