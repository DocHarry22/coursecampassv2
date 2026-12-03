import type { Course, Institution, Opportunity, SearchSuggestion } from "./search-types";

const placeholder = "/og-dashboard.png";

export const searchCoursesData: Course[] = [
  { id: "uct-bsc-computer-science", title: "BSc Computer Science", institutionId: "uct", institutionName: "University of Cape Town", institutionLogo: placeholder, thumbnail: placeholder, location: "Rondebosch, Cape Town", province: "Western Cape", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Bachelor's degree", apsRequired: 35, annualFees: 74000, deadline: "2026-07-31", matchPercentage: 98, fields: ["Computer Science", "Technology"], isBookmarked: false },
  { id: "up-bsc-data-science", title: "BSc Data Science", institutionId: "up", institutionName: "University of Pretoria", institutionLogo: placeholder, thumbnail: placeholder, location: "Hatfield, Pretoria", province: "Gauteng", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Bachelor's degree", apsRequired: 35, annualFees: 69000, deadline: "2026-06-30", matchPercentage: 95, fields: ["Data Science", "Mathematics", "Technology"], isBookmarked: false },
  { id: "uj-bsc-computer-science-informatics", title: "BSc Computer Science and Informatics", institutionId: "uj", institutionName: "University of Johannesburg", institutionLogo: placeholder, thumbnail: placeholder, location: "Auckland Park, Johannesburg", province: "Gauteng", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Bachelor's degree", apsRequired: 30, annualFees: 57000, deadline: "2026-09-30", matchPercentage: 93, fields: ["Computer Science", "Informatics"], isBookmarked: false },
  { id: "nwu-bsc-information-technology", title: "BSc Information Technology", institutionId: "nwu", institutionName: "North-West University", institutionLogo: placeholder, thumbnail: placeholder, location: "Potchefstroom", province: "North West", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Bachelor's degree", apsRequired: 28, annualFees: 52000, deadline: "2026-08-31", matchPercentage: 91, fields: ["Information Technology", "Computer Science"], isBookmarked: false },
  { id: "sun-beng-software-engineering", title: "BEng Software Engineering", institutionId: "sun", institutionName: "Stellenbosch University", institutionLogo: placeholder, thumbnail: placeholder, location: "Stellenbosch", province: "Western Cape", duration: "4 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Engineering degree", apsRequired: 40, annualFees: 78000, deadline: "2026-07-31", matchPercentage: 90, fields: ["Software Engineering", "Engineering"], isBookmarked: false },
  { id: "wits-bsc-computer-science", title: "BSc Computer Science", institutionId: "wits", institutionName: "University of the Witwatersrand", institutionLogo: placeholder, thumbnail: placeholder, location: "Braamfontein, Johannesburg", province: "Gauteng", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Bachelor's degree", apsRequired: 36, annualFees: 72000, deadline: "2026-09-30", matchPercentage: 89, fields: ["Computer Science", "Technology"], isBookmarked: false },
  { id: "unisa-bsc-computing", title: "BSc Computing", institutionId: "unisa", institutionName: "University of South Africa", institutionLogo: placeholder, thumbnail: placeholder, location: "Online", province: "Gauteng", duration: "3–6 years", studyMode: "Online", qualificationLevel: "Undergraduate", qualificationType: "Bachelor's degree", apsRequired: 24, annualFees: 32000, deadline: "2026-10-11", matchPercentage: 87, fields: ["Computing", "Information Technology"], isBookmarked: false },
  { id: "cput-dip-ict", title: "Diploma in ICT: Applications Development", institutionId: "cput", institutionName: "Cape Peninsula University of Technology", institutionLogo: placeholder, thumbnail: placeholder, location: "District Six, Cape Town", province: "Western Cape", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Diploma", apsRequired: 26, annualFees: 46000, deadline: "2026-09-30", matchPercentage: 85, fields: ["Information Technology", "Software Development"], isBookmarked: false },
  { id: "ukzn-bsc-computer-science", title: "BSc Computer Science and IT", institutionId: "ukzn", institutionName: "University of KwaZulu-Natal", institutionLogo: placeholder, thumbnail: placeholder, location: "Westville, Durban", province: "KwaZulu-Natal", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Bachelor's degree", apsRequired: 30, annualFees: 55000, deadline: "2026-09-30", matchPercentage: 83, fields: ["Computer Science", "Information Technology"], isBookmarked: false },
  { id: "uct-msc-data-science", title: "MSc Data Science", institutionId: "uct", institutionName: "University of Cape Town", institutionLogo: placeholder, thumbnail: placeholder, location: "Rondebosch, Cape Town", province: "Western Cape", duration: "1–2 years", studyMode: "Hybrid", qualificationLevel: "Postgraduate", qualificationType: "Master's degree", apsRequired: 40, annualFees: 89000, deadline: "2026-08-31", matchPercentage: 81, fields: ["Data Science", "Artificial Intelligence"], isBookmarked: false },
  { id: "tut-dip-computer-science", title: "Diploma in Computer Science", institutionId: "tut", institutionName: "Tshwane University of Technology", institutionLogo: placeholder, thumbnail: placeholder, location: "Soshanguve, Pretoria", province: "Gauteng", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Diploma", apsRequired: 26, annualFees: 43000, deadline: "2026-09-30", matchPercentage: 79, fields: ["Computer Science", "Software Development"], isBookmarked: false },
  { id: "ufs-bsc-computer-science", title: "BSc Computer Science", institutionId: "ufs", institutionName: "University of the Free State", institutionLogo: placeholder, thumbnail: placeholder, location: "Bloemfontein", province: "Free State", duration: "3 years", studyMode: "Full-time", qualificationLevel: "Undergraduate", qualificationType: "Bachelor's degree", apsRequired: 30, annualFees: 51000, deadline: "2026-09-30", matchPercentage: 77, fields: ["Computer Science", "Mathematics"], isBookmarked: false },
];

export const topInstitutionsData: Institution[] = [
  { id: "uct", name: "University of Cape Town", logo: placeholder, city: "Cape Town", province: "Western Cape", rankingLabel: "Top research fit", courseCount: 86, isBookmarked: false },
  { id: "wits", name: "University of the Witwatersrand", logo: placeholder, city: "Johannesburg", province: "Gauteng", rankingLabel: "High relevance", courseCount: 74, isBookmarked: false },
  { id: "sun", name: "Stellenbosch University", logo: placeholder, city: "Stellenbosch", province: "Western Cape", rankingLabel: "Engineering leader", courseCount: 69, isBookmarked: false },
  { id: "up", name: "University of Pretoria", logo: placeholder, city: "Pretoria", province: "Gauteng", rankingLabel: "Strong APS fit", courseCount: 93, isBookmarked: false },
  { id: "uj", name: "University of Johannesburg", logo: placeholder, city: "Johannesburg", province: "Gauteng", rankingLabel: "Career-focused", courseCount: 81, isBookmarked: false },
];

export const featuredOpportunitiesData: Opportunity[] = [
  { id: "nsfas-2027", title: "NSFAS Funding", sponsor: "National Student Financial Aid Scheme", logo: placeholder, fundingAmount: "Full funding", fundingType: "Government funding", deadline: "2026-11-30", eligibility: "Eligible public university and TVET students", isBookmarked: false },
  { id: "sasol-bursary-2027", title: "Sasol Bursary", sponsor: "Sasol Foundation", logo: placeholder, fundingAmount: "Full-cost bursary", fundingType: "Bursary", deadline: "2026-09-19", eligibility: "STEM applicants", isBookmarked: false },
  { id: "anglo-bursary-2027", title: "Anglo American Bursary", sponsor: "Anglo American", logo: placeholder, fundingAmount: "Full funding", fundingType: "Bursary", deadline: "2026-10-15", eligibility: "Mining and engineering students", isBookmarked: false },
  { id: "vodacom-bursary-2027", title: "Vodacom Bursary", sponsor: "Vodacom Foundation", logo: placeholder, fundingAmount: "Tuition + support", fundingType: "Bursary", deadline: "2026-08-31", eligibility: "Technology students", isBookmarked: false },
  { id: "allan-gray-fellowship-2027", title: "Allan Gray Orbis Fellowship", sponsor: "Allan Gray Orbis Foundation", logo: placeholder, fundingAmount: "Full funding", fundingType: "Fellowship", deadline: "2026-04-30", eligibility: "Entrepreneurial Grade 12 learners", isBookmarked: false, isClosed: true },
];

export const initialRecentSearches = ["Computer Science Degree", "University of Cape Town", "Data Science Courses", "Merit-Based Bursaries", "Mechanical Engineering"];

export const trendingSearches = [
  { query: "Artificial Intelligence", increase: 24 },
  { query: "Data Science", increase: 21 },
  { query: "Nursing", increase: 18 },
  { query: "Cybersecurity", increase: 16 },
  { query: "Business Analytics", increase: 13 },
];

export const suggestionData: SearchSuggestion[] = [
  ...searchCoursesData.slice(0, 8).map((course) => ({ id: `course-${course.id}`, group: "Courses" as const, label: course.title, query: course.title })),
  ...topInstitutionsData.map((institution) => ({ id: `institution-${institution.id}`, group: "Institutions" as const, label: institution.name, query: institution.name })),
  { id: "field-ai", group: "Study fields", label: "Artificial Intelligence", query: "Artificial Intelligence" },
  { id: "field-business", group: "Study fields", label: "Business Analytics", query: "Business Analytics" },
  { id: "field-nursing", group: "Study fields", label: "Nursing", query: "Nursing" },
];
