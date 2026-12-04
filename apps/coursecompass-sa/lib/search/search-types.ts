import type { CatalogueOffering } from "../catalogue/model";
export type SearchContentType = "courses" | "institutions" | "scholarships" | "careers";
export type SearchSort = "relevance" | "aps" | "fees" | "deadline" | "institution";

export interface SearchFilters {
  contentType: SearchContentType;
  online: boolean;
  qualificationLevel: "" | "Undergraduate" | "Postgraduate";
  aps: "" | "20" | "25" | "30" | "35" | "40";
  province: string;
  field: string;
  studyMode: string;
  maximumFees: "" | "40000" | "60000" | "80000" | "100000";
  deadline: string;
}

export interface Course {
  catalogue?: CatalogueOffering;
  id: string;
  title: string;
  institutionId: string;
  institutionName: string;
  institutionLogo: string;
  thumbnail: string;
  location: string;
  province: string;
  duration: string;
  studyMode: "Full-time" | "Part-time" | "Online" | "Hybrid";
  qualificationLevel: "Undergraduate" | "Postgraduate";
  qualificationType: string;
  apsRequired: number;
  annualFees: number | null;
  deadline: string;
  matchPercentage: number;
  fields: string[];
  isBookmarked: boolean;
}

export interface Institution {
  id: string;
  name: string;
  logo: string;
  city: string;
  province: string;
  rankingLabel: string;
  courseCount: number;
  isBookmarked: boolean;
}

export interface Opportunity {
  id: string;
  title: string;
  sponsor: string;
  logo: string;
  fundingAmount: string;
  fundingType: string;
  deadline: string;
  eligibility: string;
  isBookmarked: boolean;
  isClosed?: boolean;
}

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  filters: SearchFilters;
  createdAt: string;
}

export interface RecentSearch {
  query: string;
  searchedAt: string;
}

export interface SearchRequest {
  query: string;
  filters: SearchFilters;
  sort: SearchSort;
}

export interface SearchResponse {
  courses: Course[];
  total: number;
}

export interface SearchSuggestion {
  id: string;
  group: "Courses" | "Institutions" | "Careers" | "Bursaries" | "Study fields";
  label: string;
  query: string;
}
