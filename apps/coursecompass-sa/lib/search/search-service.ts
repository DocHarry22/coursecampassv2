import { discoveryRow,fieldLabel } from "../catalogue/discovery";
import { fetchCatalogue } from "../catalogue/client";
import { featuredOpportunitiesData, searchCoursesData, suggestionData, topInstitutionsData, trendingSearches } from "./search-data";
import type { Institution, Opportunity, SearchRequest, SearchResponse, SearchSuggestion } from "./search-types";
import { filterAndSortCourses, sanitizeSearchTerm } from "./search-utils";

function pause(milliseconds = 180): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function getSearchResults(request: SearchRequest): Promise<SearchResponse> {
  const offerings = await fetchCatalogue();
  const records = offerings.map((item) => ({ id: item.id, title: item.name, institutionId: item.institutionId, institutionName: item.institutionName, institutionLogo: "", thumbnail: "/og-public.png", location: `${item.city}, ${item.province}`, province: item.province, duration: item.durationYears===null?"Duration unconfirmed":`${item.durationYears} years`, studyMode: item.studyMode, qualificationLevel: item.studyMode==="Apprenticeship"?"Vocational" as const:"Undergraduate" as const, qualificationType: fieldLabel(item.qualificationType), apsRequired: item.requirements.minimumAps, annualFees: item.fees.scenario ? item.fees.scenario.maxCents / 100 : null, deadline: item.application.closingDate ?? "", matchPercentage: 0, fields: [fieldLabel(item.studyField)], isBookmarked: false, catalogue: item }));
  const courses = filterAndSortCourses(records, request.query, request.filters, request.sort);
  return { courses, total: courses.length, coverage:offerings.map(discoveryRow) };
}

export async function getSearchSuggestions(query: string): Promise<SearchSuggestion[]> {

  const needle = sanitizeSearchTerm(query).toLowerCase();
  if (needle.length < 2) return [];
  const suggestions: SearchSuggestion[] = (await fetchCatalogue()).map((item) => ({ id: item.id, group: "Courses", label: item.name, query: item.name }));
  return suggestions.filter((suggestion) => suggestion.label.toLowerCase().includes(needle)).slice(0, 10);
}

export async function getTrendingSearches() {
  await pause(80);
  return trendingSearches;
}

export async function getTopInstitutions(): Promise<Institution[]> {
  await pause(100);
  const offerings = await fetchCatalogue();
  return [...new Map(offerings.map((item) => [item.institutionId, item])).values()].map((item) => ({ id: item.institutionId, name: item.institutionName, logo: "", city: item.city, province: item.province, rankingLabel: "Published catalogue", courseCount: offerings.filter((row) => row.institutionId === item.institutionId).length, isBookmarked: false }));
}

export async function getFeaturedOpportunities(): Promise<Opportunity[]> {
  await pause(100);
  return featuredOpportunitiesData;
}
