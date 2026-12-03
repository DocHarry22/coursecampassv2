import type { Course, CourseField, CourseStatistics, Institution } from "./course-types";

export const COURSE_DATA_NOTICE = "Mock planning data — confirm current requirements, fees and deadlines with the institution.";
const fallbackImage = "/og-dashboard.png";
const campusImages = [
  "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1564981797816-1043664bf78d?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1606761568499-6d2451b23c66?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1574958269340-fa927503f3dd?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=80",
];

const institutionDefinitions: Institution[] = [
  { id: "uct", slug: "university-of-cape-town", name: "University of Cape Town", shortName: "UCT", logo: fallbackImage, city: "Cape Town", province: "Western Cape", courseCount: 245 },
  { id: "up", slug: "university-of-pretoria", name: "University of Pretoria", shortName: "UP", logo: fallbackImage, city: "Pretoria", province: "Gauteng", courseCount: 232 },
  { id: "uj", slug: "university-of-johannesburg", name: "University of Johannesburg", shortName: "UJ", logo: fallbackImage, city: "Johannesburg", province: "Gauteng", courseCount: 198 },
  { id: "wits", slug: "university-of-the-witwatersrand", name: "University of the Witwatersrand", shortName: "Wits", logo: fallbackImage, city: "Johannesburg", province: "Gauteng", courseCount: 176 },
  { id: "sun", slug: "stellenbosch-university", name: "Stellenbosch University", shortName: "SU", logo: fallbackImage, city: "Stellenbosch", province: "Western Cape", courseCount: 142 },
  { id: "nwu", slug: "north-west-university", name: "North-West University", shortName: "NWU", logo: fallbackImage, city: "Potchefstroom", province: "North West", courseCount: 98 },
];

const fieldDefinitions: CourseField[] = [
  { id: "information-technology", name: "Information Technology", icon: "code", courseCount: 256 },
  { id: "business-and-management", name: "Business and Management", icon: "briefcase", courseCount: 198 },
  { id: "engineering", name: "Engineering", icon: "settings", courseCount: 176 },
  { id: "health-sciences", name: "Health Sciences", icon: "heart", courseCount: 142 },
  { id: "education", name: "Education", icon: "graduation", courseCount: 98 },
];

const now = "2026-07-13T00:00:00.000Z";
const makeCourse = (course: Partial<Course> & Pick<Course, "id" | "title" | "institutionId" | "institutionName" | "city" | "province" | "studyField" | "qualificationType" | "durationYears" | "studyMode" | "apsRequired" | "status" | "matchPercentage">, imageIndex: number): Course => ({
  slug: course.id,
  description: `${course.title} is a seeded Course Compass planning example. Confirm all current entry requirements with ${course.institutionName}.`,
  institutionLogo: fallbackImage,
  campusImage: campusImages[imageIndex % campusImages.length],
  campusName: "Main Campus",
  annualFees: null,
  applicationDeadline: null,
  applicationsOpen: false,
  tags: [course.studyField, course.qualificationType],
  intakeYear: 2027,
  accreditation: "Verification pending",
  isBookmarked: false,
  createdAt: now,
  updatedAt: now,
  ...course,
  // Editorial examples cannot assert current intake availability or personal fit.
  status: "Planning example",
  matchPercentage: 0,
});

// Seeded development catalogue. Values are illustrative and are not verified institutional facts.
export const mockCourses: Course[] = [
  makeCourse({ id: "uct-bachelor-computer-science", title: "Bachelor of Computer Science", institutionId: "uct", institutionName: "University of Cape Town", city: "Cape Town", province: "Western Cape", studyField: "information-technology", qualificationType: "bachelors-degree", durationYears: 3, studyMode: "Full-time", apsRequired: 34, matchPercentage: 98, status: "Top Match" }, 0),
  makeCourse({ id: "up-beng-civil-engineering", title: "Bachelor of Engineering in Civil Engineering", institutionId: "up", institutionName: "University of Pretoria", city: "Pretoria", province: "Gauteng", studyField: "engineering", qualificationType: "bachelors-degree", durationYears: 4, studyMode: "Full-time", apsRequired: 33, matchPercentage: 95, status: "Top Match" }, 1),
  makeCourse({ id: "uj-bachelor-commerce", title: "Bachelor of Commerce", institutionId: "uj", institutionName: "University of Johannesburg", city: "Auckland Park", province: "Gauteng", studyField: "business-and-management", qualificationType: "bachelors-degree", durationYears: 3, studyMode: "Full-time", apsRequired: 30, matchPercentage: 93, status: "Popular" }, 2),
  makeCourse({ id: "wits-bachelor-laws", title: "Bachelor of Laws", institutionId: "wits", institutionName: "University of the Witwatersrand", city: "Johannesburg", province: "Gauteng", studyField: "law", qualificationType: "bachelors-degree", durationYears: 4, studyMode: "Full-time", apsRequired: 32, matchPercentage: 91, status: "Popular" }, 3),
  makeCourse({ id: "sun-bachelor-data-science", title: "Bachelor of Data Science", institutionId: "sun", institutionName: "Stellenbosch University", city: "Stellenbosch", province: "Western Cape", studyField: "information-technology", qualificationType: "bachelors-degree", durationYears: 3, studyMode: "Full-time", apsRequired: 32, matchPercentage: 90, status: "New" }, 4),
  makeCourse({ id: "nwu-bachelor-education", title: "Bachelor of Education", institutionId: "nwu", institutionName: "North-West University", city: "Potchefstroom", province: "North West", studyField: "education", qualificationType: "bachelors-degree", durationYears: 4, studyMode: "Full-time", apsRequired: 28, matchPercentage: 88, status: "Top Match" }, 5),
  makeCourse({ id: "uct-bachelor-medicine", title: "Bachelor of Medicine and Surgery", institutionId: "uct", institutionName: "University of Cape Town", city: "Observatory", province: "Western Cape", studyField: "health-sciences", qualificationType: "bachelors-degree", durationYears: 6, studyMode: "Full-time", apsRequired: 40, matchPercentage: 87, status: "Closing Soon" }, 1),
  makeCourse({ id: "up-diploma-public-management", title: "Diploma in Public Management", institutionId: "up", institutionName: "University of Pretoria", city: "Pretoria", province: "Gauteng", studyField: "business-and-management", qualificationType: "diploma", durationYears: 3, studyMode: "Part-time", apsRequired: 25, matchPercentage: 86, status: "Applications Open" }, 2),
  makeCourse({ id: "uj-higher-certificate-cybersecurity", title: "Higher Certificate in Cybersecurity", institutionId: "uj", institutionName: "University of Johannesburg", city: "Auckland Park", province: "Gauteng", studyField: "information-technology", qualificationType: "higher-certificate", durationYears: 1, studyMode: "Online", apsRequired: 20, matchPercentage: 85, status: "Online" }, 3),
  makeCourse({ id: "wits-bsc-biological-sciences", title: "Bachelor of Biological Sciences", institutionId: "wits", institutionName: "University of the Witwatersrand", city: "Johannesburg", province: "Gauteng", studyField: "natural-sciences", qualificationType: "bachelors-degree", durationYears: 3, studyMode: "Full-time", apsRequired: 32, matchPercentage: 84, status: "Applications Open" }, 4),
  makeCourse({ id: "sun-beng-mechatronics", title: "Bachelor of Engineering in Mechatronics", institutionId: "sun", institutionName: "Stellenbosch University", city: "Stellenbosch", province: "Western Cape", studyField: "engineering", qualificationType: "bachelors-degree", durationYears: 4, studyMode: "Full-time", apsRequired: 36, matchPercentage: 83, status: "Popular" }, 5),
  makeCourse({ id: "nwu-ba-humanities", title: "Bachelor of Arts in Humanities", institutionId: "nwu", institutionName: "North-West University", city: "Mahikeng", province: "North West", studyField: "humanities", qualificationType: "bachelors-degree", durationYears: 3, studyMode: "Distance Learning", apsRequired: 25, matchPercentage: 82, status: "New" }, 0),
  makeCourse({ id: "uct-honours-finance", title: "Bachelor of Commerce Honours in Finance", institutionId: "uct", institutionName: "University of Cape Town", city: "Cape Town", province: "Western Cape", studyField: "business-and-management", qualificationType: "honours-degree", durationYears: 1, studyMode: "Hybrid", apsRequired: 34, matchPercentage: 81, status: "New" }, 2),
  makeCourse({ id: "up-bsc-agriculture", title: "Bachelor of Science in Agriculture", institutionId: "up", institutionName: "University of Pretoria", city: "Pretoria", province: "Gauteng", studyField: "agriculture", qualificationType: "bachelors-degree", durationYears: 4, studyMode: "Full-time", apsRequired: 30, matchPercentage: 80, status: "Applications Open" }, 0),
  makeCourse({ id: "uj-diploma-architecture", title: "Diploma in Architecture", institutionId: "uj", institutionName: "University of Johannesburg", city: "Doornfontein", province: "Gauteng", studyField: "built-environment", qualificationType: "diploma", durationYears: 3, studyMode: "Full-time", apsRequired: 28, matchPercentage: 79, status: "Popular" }, 1),
  makeCourse({ id: "wits-masters-public-health", title: "Master of Public Health", institutionId: "wits", institutionName: "University of the Witwatersrand", city: "Johannesburg", province: "Gauteng", studyField: "health-sciences", qualificationType: "masters-degree", durationYears: 2, studyMode: "Hybrid", apsRequired: 34, matchPercentage: 78, status: "Online" }, 3),
  makeCourse({ id: "sun-short-project-management", title: "Short Course in Project Management", institutionId: "sun", institutionName: "Stellenbosch University", city: "Stellenbosch", province: "Western Cape", studyField: "business-and-management", qualificationType: "short-course", durationYears: 0.5, studyMode: "Online", apsRequired: 20, matchPercentage: 77, status: "Online" }, 4),
  makeCourse({ id: "nwu-advanced-diploma-education", title: "Advanced Diploma in Education", institutionId: "nwu", institutionName: "North-West University", city: "Potchefstroom", province: "North West", studyField: "education", qualificationType: "advanced-diploma", durationYears: 1, studyMode: "Distance Learning", apsRequired: 25, matchPercentage: 76, status: "Applications Open" }, 5),
];

export const courseInstitutions = institutionDefinitions.map((institution) => ({ ...institution, courseCount: mockCourses.filter((course) => course.institutionId === institution.id).length }));
export const recommendedCourseFields = fieldDefinitions.map((field) => ({ ...field, courseCount: mockCourses.filter((course) => course.studyField === field.id).length }));

export const baseCourseStatistics: CourseStatistics = {
  totalCourses: mockCourses.length,
  institutionCount: new Set(mockCourses.map((course) => course.institutionId)).size,
  savedCourses: 0,
  recommendedCourses: 0,
  openApplications: 0,
};

export function findMockCourse(idOrSlug: string): Course | undefined {
  return mockCourses.find((course) => course.id === idOrSlug || course.slug === idOrSlug);
}
