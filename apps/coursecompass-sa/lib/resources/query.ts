import { resourceCollections, resourceFormats, type Resource, type ResourceCollection } from "./catalogue";

export const resourceFacets = {
  type: "Resource type",
  level: "Grade or study level",
  subject: "Subject",
  institution: "Institution",
  province: "Province",
  year: "Year",
  language: "Language",
  format: "Format",
} as const;

type Facet = keyof typeof resourceFacets;
type ResourceSort = "relevance" | "newest" | "title";
type SearchParams = Record<string, string | string[] | undefined>;

export type ResourceQuery = {
  q: string;
  collection: ResourceCollection | "";
  sort: ResourceSort;
  page: number;
} & Record<Facet, string>;

const facetedKeys = Object.keys(resourceFacets) as Facet[];
const pageSize = 12;
const collator = new Intl.Collator("en-ZA", { numeric: true, sensitivity: "base" });

export function readResourceQuery(params: SearchParams): ResourceQuery {
  const read = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) ?? "";
  };
  const collection = read("collection");
  const sort = read("sort");
  const page = Number(read("page"));
  return {
    q: read("q"),
    collection: Object.hasOwn(resourceCollections, collection) ? collection as ResourceCollection : "",
    type: read("type"),
    level: read("level"),
    subject: read("subject"),
    institution: read("institution"),
    province: read("province"),
    year: read("year"),
    language: read("language"),
    format: read("format"),
    sort: sort === "newest" || sort === "title" ? sort : "relevance",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

export function resourceLibraryHref(query: Partial<ResourceQuery> = {}, goToResults = true): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value && !(key === "page" && value === 1) && !(key === "sort" && value === "relevance")) {
      params.set(key, String(value));
    }
  }
  const search = params.toString();
  return `/resources${search ? `?${search}` : ""}${goToResults ? "#library-results" : ""}`;
}

function normalize(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

function searchTokens(value: string) {
  return normalize(value)
    .replace(/\b(?:gr|g) ?(r|1[0-2]|[1-9])\b/g, "grade $1")
    .replace(/\bp([12])\b/g, "paper $1")
    .replace(/\bmatric\b/g, "grade 12")
    .replace(/\bvarsity\b/g, "university")
    .replace(/\bmaths? lit(?:eracy)?\b/g, "mathematical literacy")
    .replace(/\bmaths\b/g, "mathematics")
    .replace(/\b(?:physics|physical science)\b/g, "physical sciences")
    .replace(/\bmarking (?:guidelines|memoranda)\b/g, "memo")
    .split(" ").filter(Boolean);
}

const valuesFor: Record<Facet, (resource: Resource) => string[]> = {
  type: (resource) => [resource.type],
  level: (resource) => resource.levels ?? [],
  subject: (resource) => resource.subject ? [resource.subject] : [],
  institution: (resource) => resource.institution ? [resource.institution] : [],
  province: (resource) => resource.provinces ?? [],
  year: (resource) => resource.year ? [String(resource.year)] : [],
  language: (resource) => resource.languages ?? [],
  format: resourceFormats,
};

function relevance(resource: Resource, tokens: string[]) {
  const title = normalize(resource.title);
  const context = normalize([
    resource.title, resource.summary, resource.publisher, resource.type, resource.institution,
    resource.subject, resource.year, resource.session, resourceCollections[resource.collection],
    ...(resource.levels ?? []), ...(resource.keywords ?? []), ...(resource.languages ?? []), ...(resource.provinces ?? []),
    ...(resource.assets?.map(({ title: assetTitle }) => assetTitle) ?? []),
  ].join(" "));
  const searchable = ` ${context} `;
  if (tokens.some((token) => !searchable.includes(` ${token} `))) return -1;
  if (!tokens.length) return 0;
  return (title.includes(tokens.join(" ")) ? 20 : 0) + tokens.filter((token) => ` ${title} `.includes(` ${token} `)).length;
}

export function browseResources(all: Resource[], query: ResourceQuery) {
  const scope = all.filter((resource) => !query.collection || resource.collection === query.collection);
  const tokens = searchTokens(query.q);
  const matches = scope.flatMap((resource) => {
    if (facetedKeys.some((key) => query[key] && !valuesFor[key](resource).some((value) => normalize(value) === normalize(query[key])))) return [];
    const score = relevance(resource, tokens);
    return score < 0 ? [] : [{ resource, score }];
  });

  matches.sort((a, b) => {
    if (query.sort === "title") return collator.compare(a.resource.title, b.resource.title);
    if (query.sort === "newest") {
      return (b.resource.year ?? 0) - (a.resource.year ?? 0)
        || b.resource.checkedOn.localeCompare(a.resource.checkedOn);
    }
    return b.score - a.score;
  });

  const facets = facetedKeys.map((key) => {
    const values = Array.from(new Set(scope.flatMap(valuesFor[key])));
    const current = values.find((value) => normalize(value) === normalize(query[key])) ?? query[key];
    if (current && !values.includes(current)) values.push(current);
    values.sort((a, b) => key === "year" ? collator.compare(b, a) : collator.compare(a, b));
    return { key, label: resourceFacets[key], values, current };
  });

  const lastPage = Math.max(1, Math.ceil(matches.length / pageSize));
  const page = Math.min(query.page, lastPage);
  return {
    items: matches.slice((page - 1) * pageSize, page * pageSize).map(({ resource }) => resource),
    total: matches.length, page, lastPage, facets,
  };
}
