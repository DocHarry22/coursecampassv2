import { featuredOpportunitiesData, searchCoursesData, suggestionData, topInstitutionsData, trendingSearches } from "./search-data";
import type { Institution, Opportunity, SearchRequest, SearchResponse, SearchSuggestion } from "./search-types";
import { filterAndSortCourses, sanitizeSearchTerm } from "./search-utils";

function pause(milliseconds = 180): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function getSearchResults(request: SearchRequest): Promise<SearchResponse> {
  await pause();
  if (sanitizeSearchTerm(request.query).toLowerCase() === "simulate error") throw new Error("Search is temporarily unavailable. Please try again.");
  const courses = filterAndSortCourses(searchCoursesData, request.query, request.filters, request.sort);
  return { courses, total: courses.length };
}

export async function getSearchSuggestions(query: string): Promise<SearchSuggestion[]> {
  await pause(90);
  const needle = sanitizeSearchTerm(query).toLowerCase();
  if (needle.length < 2) return [];
  return suggestionData.filter((suggestion) => suggestion.label.toLowerCase().includes(needle)).slice(0, 10);
}

export async function getTrendingSearches() {
  await pause(80);
  return trendingSearches;
}

export async function getTopInstitutions(): Promise<Institution[]> {
  await pause(100);
  return topInstitutionsData;
}

export async function getFeaturedOpportunities(): Promise<Opportunity[]> {
  await pause(100);
  return featuredOpportunitiesData;
}
