import type { CatalogueOffering } from "../catalogue/model";
export type CourseStatus = "Top Match" | "Popular" | "New" | "Applications Open" | "Closing Soon" | "Online" | "Planning example" | "Source checked";
export type CourseStudyMode = "Full-time" | "Part-time" | "Online" | "Apprenticeship" | "Distance Learning" | "Hybrid";
export type CourseView = "grid" | "list";

export interface Course {
  catalogue?: CatalogueOffering;
  id: string;
  slug: string;
  title: string;
  description: string;
  institutionId: string;
  institutionName: string;
  institutionLogo: string;
  campusImage: string;
  campusName: string;
  city: string;
  province: string;
  studyField: string;
  qualificationType: string;
  durationYears: number | null;
  studyMode: CourseStudyMode;
  apsRequired: number | null;
  annualFees: number | null;
  applicationDeadline: string | null;
  applicationsOpen: boolean;
  status: CourseStatus;
  matchPercentage: number;
  tags: string[];
  intakeYear: number;
  accreditation: string;
  isBookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Institution {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  logo: string;
  city: string;
  province: string;
  courseCount: number;
}

export interface CourseField {
  id: string;
  name: string;
  icon: string;
  courseCount: number;
}

export interface CourseStatistics {
  totalCourses: number;
  institutionCount: number;
  savedCourses: number;
  recommendedCourses: number;
  openApplications: number;
}

export interface CourseSearchParams {
  province: string;
  campus: string;
  intake: string;
  institution: string;
  query: string;
  field: string;
  qualification: string;
  aps: string;
  studyMode: string;
  duration: string;
  sort: string;
  page: number;
  pageSize: 12 | 24 | 48;
  view: CourseView;
}

export interface CourseSearchResponse {
  courses: Course[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  isMockData: boolean;
}

export interface CourseSuggestion {
  id: string;
  group: "Courses" | "Institutions" | "Study fields" | "Qualifications";
  label: string;
  query: string;
  field?: string;
}

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string };
}
