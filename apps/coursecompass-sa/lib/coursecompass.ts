/**
 * CourseCompass's portable, dependency-free domain layer.
 *
 * All seeded admission scores, subject thresholds, dates, and funding criteria
 * are demonstration records pending annual confirmation from official sources.
 * The calculation and matching helpers are deterministic and safe to use in
 * React, Cloudflare Workers, or other standards-based JavaScript runtimes.
 */

export const DEMONSTRATION_DATA_NOTICE =
  "Demonstration data only — admission thresholds, application dates, and funding criteria are pending annual verification with the relevant institution or provider.";

export const ADMISSION_GUIDANCE_NOTICE =
  "CourseCompass provides guidance, not an admission decision or guarantee. Confirm current requirements directly with the institution before applying.";

export type VerificationStatus =
  | "verified"
  | "pending_verification"
  | "archived";

export type DataStatus = "demonstration" | "official";

export interface SourceMetadata {
  dataStatus: DataStatus;
  verificationStatus: VerificationStatus;
  sourceTitle: string;
  sourceUrl: string | null;
  sourceOrganisation: string;
  effectiveAcademicYear: number | null;
  lastVerifiedAt: string | null;
  annualVerificationRequired: boolean;
  notes: string;
}

export type Province =
  | "Eastern Cape"
  | "Free State"
  | "Gauteng"
  | "KwaZulu-Natal"
  | "Limpopo"
  | "Mpumalanga"
  | "Northern Cape"
  | "North West"
  | "Western Cape";

export const provinces: readonly Province[] = [
  "Eastern Cape",
  "Free State",
  "Gauteng",
  "KwaZulu-Natal",
  "Limpopo",
  "Mpumalanga",
  "Northern Cape",
  "North West",
  "Western Cape",
];

export type NSCSubjectId =
  | "home-language"
  | "first-additional-language"
  | "mathematics"
  | "mathematical-literacy"
  | "technical-mathematics"
  | "life-orientation"
  | "physical-sciences"
  | "technical-sciences"
  | "life-sciences"
  | "agricultural-sciences"
  | "geography"
  | "information-technology"
  | "computer-applications-technology"
  | "engineering-graphics-and-design"
  | "civil-technology"
  | "electrical-technology"
  | "mechanical-technology"
  | "accounting"
  | "business-studies"
  | "economics"
  | "history"
  | "tourism"
  | "visual-arts";

export type SubjectCategory =
  | "language"
  | "mathematics"
  | "science"
  | "technology"
  | "commerce"
  | "humanities"
  | "agriculture"
  | "arts"
  | "life_orientation";

export interface NSCSubject {
  id: NSCSubjectId;
  name: string;
  shortName: string;
  category: SubjectCategory;
  aliases: readonly string[];
  isRequiredCategory: boolean;
}

export const nscSubjects: readonly NSCSubject[] = [
  {
    id: "home-language",
    name: "Home Language",
    shortName: "Home Language",
    category: "language",
    aliases: ["hl", "home lang"],
    isRequiredCategory: true,
  },
  {
    id: "first-additional-language",
    name: "First Additional Language",
    shortName: "First Additional Language",
    category: "language",
    aliases: ["fal", "additional language", "first additional lang"],
    isRequiredCategory: true,
  },
  {
    id: "mathematics",
    name: "Mathematics",
    shortName: "Mathematics",
    category: "mathematics",
    aliases: ["maths", "math"],
    isRequiredCategory: false,
  },
  {
    id: "mathematical-literacy",
    name: "Mathematical Literacy",
    shortName: "Maths Literacy",
    category: "mathematics",
    aliases: ["maths literacy", "math literacy", "math lit"],
    isRequiredCategory: false,
  },
  {
    id: "technical-mathematics",
    name: "Technical Mathematics",
    shortName: "Technical Maths",
    category: "mathematics",
    aliases: ["technical maths", "tech maths"],
    isRequiredCategory: false,
  },
  {
    id: "life-orientation",
    name: "Life Orientation",
    shortName: "Life Orientation",
    category: "life_orientation",
    aliases: ["lo", "life orient"],
    isRequiredCategory: true,
  },
  {
    id: "physical-sciences",
    name: "Physical Sciences",
    shortName: "Physical Sciences",
    category: "science",
    aliases: ["physical science", "physics", "physics and chemistry"],
    isRequiredCategory: false,
  },
  {
    id: "technical-sciences",
    name: "Technical Sciences",
    shortName: "Technical Sciences",
    category: "science",
    aliases: ["technical science", "tech science"],
    isRequiredCategory: false,
  },
  {
    id: "life-sciences",
    name: "Life Sciences",
    shortName: "Life Sciences",
    category: "science",
    aliases: ["life science", "biology"],
    isRequiredCategory: false,
  },
  {
    id: "agricultural-sciences",
    name: "Agricultural Sciences",
    shortName: "Agricultural Sciences",
    category: "agriculture",
    aliases: ["agricultural science", "agriculture"],
    isRequiredCategory: false,
  },
  {
    id: "geography",
    name: "Geography",
    shortName: "Geography",
    category: "humanities",
    aliases: ["geo"],
    isRequiredCategory: false,
  },
  {
    id: "information-technology",
    name: "Information Technology",
    shortName: "IT",
    category: "technology",
    aliases: ["it", "information tech"],
    isRequiredCategory: false,
  },
  {
    id: "computer-applications-technology",
    name: "Computer Applications Technology",
    shortName: "CAT",
    category: "technology",
    aliases: ["cat", "computer applications"],
    isRequiredCategory: false,
  },
  {
    id: "engineering-graphics-and-design",
    name: "Engineering Graphics and Design",
    shortName: "EGD",
    category: "technology",
    aliases: ["egd", "engineering graphics"],
    isRequiredCategory: false,
  },
  {
    id: "civil-technology",
    name: "Civil Technology",
    shortName: "Civil Technology",
    category: "technology",
    aliases: ["civil tech"],
    isRequiredCategory: false,
  },
  {
    id: "electrical-technology",
    name: "Electrical Technology",
    shortName: "Electrical Technology",
    category: "technology",
    aliases: ["electrical tech"],
    isRequiredCategory: false,
  },
  {
    id: "mechanical-technology",
    name: "Mechanical Technology",
    shortName: "Mechanical Technology",
    category: "technology",
    aliases: ["mechanical tech"],
    isRequiredCategory: false,
  },
  {
    id: "accounting",
    name: "Accounting",
    shortName: "Accounting",
    category: "commerce",
    aliases: [],
    isRequiredCategory: false,
  },
  {
    id: "business-studies",
    name: "Business Studies",
    shortName: "Business Studies",
    category: "commerce",
    aliases: ["business"],
    isRequiredCategory: false,
  },
  {
    id: "economics",
    name: "Economics",
    shortName: "Economics",
    category: "commerce",
    aliases: [],
    isRequiredCategory: false,
  },
  {
    id: "history",
    name: "History",
    shortName: "History",
    category: "humanities",
    aliases: [],
    isRequiredCategory: false,
  },
  {
    id: "tourism",
    name: "Tourism",
    shortName: "Tourism",
    category: "humanities",
    aliases: [],
    isRequiredCategory: false,
  },
  {
    id: "visual-arts",
    name: "Visual Arts",
    shortName: "Visual Arts",
    category: "arts",
    aliases: ["art"],
    isRequiredCategory: false,
  },
];

export interface SubjectMark {
  subjectId: string;
  mark: number;
  subjectName?: string;
}

export interface PointBand {
  minimumPercentage: number;
  maximumPercentage: number;
  points: number;
}

export const demonstrationNscPointBands: readonly PointBand[] = [
  { minimumPercentage: 80, maximumPercentage: 100, points: 7 },
  { minimumPercentage: 70, maximumPercentage: 79.999, points: 6 },
  { minimumPercentage: 60, maximumPercentage: 69.999, points: 5 },
  { minimumPercentage: 50, maximumPercentage: 59.999, points: 4 },
  { minimumPercentage: 40, maximumPercentage: 49.999, points: 3 },
  { minimumPercentage: 30, maximumPercentage: 39.999, points: 2 },
  { minimumPercentage: 0, maximumPercentage: 29.999, points: 1 },
];

export type InstitutionApsMethodId =
  | "general-demo"
  | "wits-demo"
  | "up-demo"
  | "uj-demo";

export interface InstitutionApsMethod {
  id: InstitutionApsMethodId;
  institutionId: string | null;
  name: string;
  explanation: string;
  includedSubjectCount: number;
  includeLifeOrientation: boolean;
  exclusions: readonly string[];
  pointBands: readonly PointBand[];
  maximumScore: number;
  source: SourceMetadata;
}

function pendingSource(
  sourceOrganisation: string,
  sourceTitle = "Official source required before publication",
): SourceMetadata {
  return {
    dataStatus: "demonstration",
    verificationStatus: "pending_verification",
    sourceTitle,
    sourceUrl: null,
    sourceOrganisation,
    effectiveAcademicYear: 2027,
    lastVerifiedAt: null,
    annualVerificationRequired: true,
    notes: DEMONSTRATION_DATA_NOTICE,
  };
}

export const apsMethods: readonly InstitutionApsMethod[] = [
  {
    id: "general-demo",
    institutionId: null,
    name: "General NSC demonstration method",
    explanation:
      "Adds the best six demonstration subject-level points. Life Orientation is excluded by default and can be included explicitly for scenario testing.",
    includedSubjectCount: 6,
    includeLifeOrientation: false,
    exclusions: [],
    pointBands: demonstrationNscPointBands,
    maximumScore: 42,
    source: pendingSource("CourseCompass", "Demonstration APS configuration"),
  },
  {
    id: "wits-demo",
    institutionId: "wits",
    name: "Wits demonstration method — verify annually",
    explanation:
      "A demonstration configuration for comparing six subjects; it is not a current Wits admissions rule.",
    includedSubjectCount: 6,
    includeLifeOrientation: false,
    exclusions: [],
    pointBands: demonstrationNscPointBands,
    maximumScore: 42,
    source: pendingSource("University of the Witwatersrand"),
  },
  {
    id: "up-demo",
    institutionId: "up",
    name: "UP demonstration method — verify annually",
    explanation:
      "A demonstration configuration for comparing six subjects; it is not a current University of Pretoria admissions rule.",
    includedSubjectCount: 6,
    includeLifeOrientation: false,
    exclusions: [],
    pointBands: demonstrationNscPointBands,
    maximumScore: 42,
    source: pendingSource("University of Pretoria"),
  },
  {
    id: "uj-demo",
    institutionId: "uj",
    name: "UJ demonstration method — verify annually",
    explanation:
      "A demonstration configuration for comparing six subjects; it is not a current University of Johannesburg admissions rule.",
    includedSubjectCount: 6,
    includeLifeOrientation: false,
    exclusions: [],
    pointBands: demonstrationNscPointBands,
    maximumScore: 42,
    source: pendingSource("University of Johannesburg"),
  },
];

export type InstitutionType =
  | "traditional_university"
  | "comprehensive_university"
  | "university_of_technology"
  | "tvet_college"
  | "private_higher_education"
  | "occupational_training_provider";

export type StudyRoute =
  | "university"
  | "university_of_technology"
  | "tvet"
  | "learnership"
  | "apprenticeship"
  | "occupational";

export interface Institution {
  id: string;
  slug: string;
  name: string;
  abbreviation: string;
  type: InstitutionType;
  provinces: readonly Province[];
  routes: readonly StudyRoute[];
  websiteUrl: string | null;
  isPlaceholder: boolean;
  source: SourceMetadata;
}

export const institutions: readonly Institution[] = [
  {
    id: "wits",
    slug: "university-of-the-witwatersrand",
    name: "University of the Witwatersrand",
    abbreviation: "Wits",
    type: "traditional_university",
    provinces: ["Gauteng"],
    routes: ["university"],
    websiteUrl: null,
    isPlaceholder: false,
    source: pendingSource("University of the Witwatersrand"),
  },
  {
    id: "up",
    slug: "university-of-pretoria",
    name: "University of Pretoria",
    abbreviation: "UP",
    type: "traditional_university",
    provinces: ["Gauteng"],
    routes: ["university"],
    websiteUrl: null,
    isPlaceholder: false,
    source: pendingSource("University of Pretoria"),
  },
  {
    id: "uj",
    slug: "university-of-johannesburg",
    name: "University of Johannesburg",
    abbreviation: "UJ",
    type: "comprehensive_university",
    provinces: ["Gauteng"],
    routes: ["university", "university_of_technology"],
    websiteUrl: null,
    isPlaceholder: false,
    source: pendingSource("University of Johannesburg"),
  },
  {
    id: "spu",
    slug: "sol-plaatje-university",
    name: "Sol Plaatje University",
    abbreviation: "SPU",
    type: "traditional_university",
    provinces: ["Northern Cape"],
    routes: ["university"],
    websiteUrl: null,
    isPlaceholder: false,
    source: pendingSource("Sol Plaatje University"),
  },
  {
    id: "northern-cape-urban-tvet",
    slug: "northern-cape-urban-tvet-college",
    name: "Northern Cape Urban TVET College",
    abbreviation: "NCUTVET",
    type: "tvet_college",
    provinces: ["Northern Cape"],
    routes: ["tvet"],
    websiteUrl: null,
    isPlaceholder: false,
    source: pendingSource("Northern Cape Urban TVET College"),
  },
  {
    id: "northern-cape-rural-tvet",
    slug: "northern-cape-rural-tvet-college",
    name: "Northern Cape Rural TVET College",
    abbreviation: "NCRTVET",
    type: "tvet_college",
    provinces: ["Northern Cape"],
    routes: ["tvet"],
    websiteUrl: null,
    isPlaceholder: false,
    source: pendingSource("Northern Cape Rural TVET College"),
  },
  {
    id: "provider-to-confirm",
    slug: "accredited-provider-to-confirm",
    name: "Accredited occupational provider — provider to be selected",
    abbreviation: "Provider TBC",
    type: "occupational_training_provider",
    provinces: provinces,
    routes: ["learnership", "apprenticeship", "occupational"],
    websiteUrl: null,
    isPlaceholder: true,
    source: pendingSource("Relevant SETA, QCTO, employer, or training provider"),
  },
];

export type InterestTag =
  | "machines"
  | "people"
  | "mathematical_problem_solving"
  | "laboratory"
  | "computing"
  | "design_and_construction"
  | "mining_and_earth"
  | "environment"
  | "water_and_sanitation"
  | "agriculture"
  | "business"
  | "hands_on"
  | "field_work";

export type FieldTag =
  | "engineering"
  | "chemical_engineering"
  | "civil_engineering"
  | "electrical_engineering"
  | "mechanical_engineering"
  | "physical_sciences"
  | "computing"
  | "data_science"
  | "mining"
  | "geology"
  | "metallurgy"
  | "mineral_processing"
  | "water"
  | "environment"
  | "artisan"
  | "built_environment";

export type QualificationType =
  | "bachelor_degree"
  | "diploma"
  | "higher_certificate"
  | "extended_programme"
  | "national_certificate_vocational"
  | "occupational_certificate"
  | "apprenticeship"
  | "learnership";

export type DeliveryMode = "contact" | "online" | "blended" | "work_based";

export type AdmissionAssessment =
  | "aps_and_subjects"
  | "subject_requirements"
  | "provider_confirmation_required";

export interface SubjectRequirement {
  id: string;
  label: string;
  subjectOptions: readonly string[];
  minimumMark: number;
  required: boolean;
  explanation: string;
}

export interface Programme {
  id: string;
  slug: string;
  institutionId: string;
  faculty: string;
  name: string;
  qualificationType: QualificationType;
  route: StudyRoute;
  nqfLevel: number | null;
  durationYears: number | null;
  campus: string | null;
  deliveryModes: readonly DeliveryMode[];
  fieldTags: readonly FieldTag[];
  interestTags: readonly InterestTag[];
  minimumAps: number | null;
  apsMethodId: InstitutionApsMethodId;
  subjectRequirements: readonly SubjectRequirement[];
  recommendedSubjects: readonly string[];
  admissionAssessment: AdmissionAssessment;
  extendedProgrammeAvailable: boolean;
  relatedCareerIds: readonly string[];
  alternativeProgrammeIds: readonly string[];
  applicationOpeningDate: string | null;
  applicationClosingDate: string | null;
  internationalClosingDate: string | null;
  isActive: boolean;
  dataLabel: string;
  thresholdNotice: string;
  source: SourceMetadata;
}

const DEMONSTRATION_LISTING_LABEL =
  "Demonstration listing — pending annual verification";

const languageRequirement: SubjectRequirement = {
  id: "language-demo-50",
  label: "Language threshold (demonstration)",
  subjectOptions: ["home-language", "first-additional-language"],
  minimumMark: 50,
  required: true,
  explanation:
    "A demonstration language threshold. Confirm the accepted language and current mark requirement with the institution.",
};

export const programmes: readonly Programme[] = [
  {
    id: "wits-beng-chemical-engineering-demo",
    slug: "beng-chemical-engineering-demonstration",
    institutionId: "wits",
    faculty: "Engineering",
    name: "Bachelor of Engineering pathway in Chemical Engineering",
    qualificationType: "bachelor_degree",
    route: "university",
    nqfLevel: 8,
    durationYears: 4,
    campus: null,
    deliveryModes: ["contact"],
    fieldTags: ["engineering", "chemical_engineering"],
    interestTags: [
      "mathematical_problem_solving",
      "laboratory",
      "design_and_construction",
    ],
    minimumAps: 38,
    apsMethodId: "wits-demo",
    subjectRequirements: [
      languageRequirement,
      {
        id: "mathematics-demo-70",
        label: "Mathematics threshold (demonstration)",
        subjectOptions: ["mathematics"],
        minimumMark: 70,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
      {
        id: "physical-sciences-demo-65",
        label: "Physical Sciences threshold (demonstration)",
        subjectOptions: ["physical-sciences"],
        minimumMark: 65,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
    ],
    recommendedSubjects: ["engineering-graphics-and-design"],
    admissionAssessment: "aps_and_subjects",
    extendedProgrammeAvailable: false,
    relatedCareerIds: ["chemical-engineer", "process-engineer", "chemist"],
    alternativeProgrammeIds: [
      "up-bsc-physical-sciences-demo",
      "uj-diploma-mining-engineering-demo",
      "ncrtvet-ncv-engineering-related-design-demo",
    ],
    applicationOpeningDate: "2027-04-01",
    applicationClosingDate: "2027-09-30",
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("University of the Witwatersrand"),
  },
  {
    id: "up-bsc-physical-sciences-demo",
    slug: "bsc-physical-sciences-demonstration",
    institutionId: "up",
    faculty: "Natural and Agricultural Sciences",
    name: "Bachelor of Science pathway in Physical Sciences",
    qualificationType: "bachelor_degree",
    route: "university",
    nqfLevel: 7,
    durationYears: 3,
    campus: null,
    deliveryModes: ["contact"],
    fieldTags: ["physical_sciences"],
    interestTags: ["mathematical_problem_solving", "laboratory"],
    minimumAps: 32,
    apsMethodId: "up-demo",
    subjectRequirements: [
      languageRequirement,
      {
        id: "mathematics-demo-60",
        label: "Mathematics threshold (demonstration)",
        subjectOptions: ["mathematics"],
        minimumMark: 60,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
      {
        id: "physical-sciences-demo-60",
        label: "Physical Sciences threshold (demonstration)",
        subjectOptions: ["physical-sciences"],
        minimumMark: 60,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
    ],
    recommendedSubjects: ["life-sciences", "geography"],
    admissionAssessment: "aps_and_subjects",
    extendedProgrammeAvailable: true,
    relatedCareerIds: ["chemist", "laboratory-technologist", "geologist"],
    alternativeProgrammeIds: [
      "uj-diploma-mining-engineering-demo",
      "ncrtvet-ncv-engineering-related-design-demo",
    ],
    applicationOpeningDate: "2027-04-01",
    applicationClosingDate: "2027-09-30",
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("University of Pretoria"),
  },
  {
    id: "uj-diploma-mining-engineering-demo",
    slug: "diploma-mining-engineering-demonstration",
    institutionId: "uj",
    faculty: "Engineering and the Built Environment",
    name: "Diploma pathway in Mining Engineering",
    qualificationType: "diploma",
    route: "university_of_technology",
    nqfLevel: 6,
    durationYears: 3,
    campus: null,
    deliveryModes: ["contact"],
    fieldTags: ["engineering", "mining"],
    interestTags: ["mining_and_earth", "machines", "field_work"],
    minimumAps: 28,
    apsMethodId: "uj-demo",
    subjectRequirements: [
      {
        ...languageRequirement,
        id: "language-demo-45",
        minimumMark: 45,
      },
      {
        id: "mathematics-demo-50",
        label: "Mathematics threshold (demonstration)",
        subjectOptions: ["mathematics", "technical-mathematics"],
        minimumMark: 50,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
      {
        id: "science-demo-50",
        label: "Science threshold (demonstration)",
        subjectOptions: ["physical-sciences", "technical-sciences"],
        minimumMark: 50,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
    ],
    recommendedSubjects: ["engineering-graphics-and-design", "geography"],
    admissionAssessment: "aps_and_subjects",
    extendedProgrammeAvailable: true,
    relatedCareerIds: [
      "mining-engineer",
      "mineral-processing-technician",
      "geologist",
    ],
    alternativeProgrammeIds: [
      "ncrtvet-ncv-engineering-related-design-demo",
      "occupational-millwright-pathway-demo",
    ],
    applicationOpeningDate: "2027-04-01",
    applicationClosingDate: "2027-10-31",
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("University of Johannesburg"),
  },
  {
    id: "spu-bsc-data-science-demo",
    slug: "bsc-data-science-demonstration",
    institutionId: "spu",
    faculty: "Natural and Applied Sciences",
    name: "Bachelor of Science pathway in Data Science",
    qualificationType: "bachelor_degree",
    route: "university",
    nqfLevel: 7,
    durationYears: 3,
    campus: null,
    deliveryModes: ["contact"],
    fieldTags: ["computing", "data_science"],
    interestTags: ["computing", "mathematical_problem_solving"],
    minimumAps: 30,
    apsMethodId: "general-demo",
    subjectRequirements: [
      languageRequirement,
      {
        id: "mathematics-demo-60-data",
        label: "Mathematics threshold (demonstration)",
        subjectOptions: ["mathematics"],
        minimumMark: 60,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
    ],
    recommendedSubjects: [
      "information-technology",
      "computer-applications-technology",
    ],
    admissionAssessment: "aps_and_subjects",
    extendedProgrammeAvailable: false,
    relatedCareerIds: ["data-scientist", "software-developer"],
    alternativeProgrammeIds: ["ncutvet-ncv-electrical-infrastructure-demo"],
    applicationOpeningDate: "2027-04-01",
    applicationClosingDate: "2027-11-30",
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("Sol Plaatje University"),
  },
  {
    id: "uj-diploma-civil-engineering-demo",
    slug: "diploma-civil-engineering-demonstration",
    institutionId: "uj",
    faculty: "Engineering and the Built Environment",
    name: "Diploma pathway in Civil Engineering",
    qualificationType: "diploma",
    route: "university_of_technology",
    nqfLevel: 6,
    durationYears: 3,
    campus: null,
    deliveryModes: ["contact"],
    fieldTags: ["engineering", "civil_engineering", "built_environment"],
    interestTags: ["design_and_construction", "field_work"],
    minimumAps: 26,
    apsMethodId: "uj-demo",
    subjectRequirements: [
      {
        id: "mathematics-demo-50-civil",
        label: "Mathematics threshold (demonstration)",
        subjectOptions: ["mathematics", "technical-mathematics"],
        minimumMark: 50,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
      {
        id: "science-demo-50-civil",
        label: "Science threshold (demonstration)",
        subjectOptions: ["physical-sciences", "technical-sciences"],
        minimumMark: 50,
        required: true,
        explanation: DEMONSTRATION_DATA_NOTICE,
      },
    ],
    recommendedSubjects: ["engineering-graphics-and-design"],
    admissionAssessment: "aps_and_subjects",
    extendedProgrammeAvailable: true,
    relatedCareerIds: ["civil-engineering-technician", "water-engineer"],
    alternativeProgrammeIds: [
      "ncrtvet-ncv-engineering-related-design-demo",
      "ncutvet-ncv-electrical-infrastructure-demo",
    ],
    applicationOpeningDate: "2027-04-01",
    applicationClosingDate: "2027-10-31",
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("University of Johannesburg"),
  },
  {
    id: "ncutvet-ncv-electrical-infrastructure-demo",
    slug: "ncv-electrical-infrastructure-construction-demonstration",
    institutionId: "northern-cape-urban-tvet",
    faculty: "Engineering Studies",
    name: "NC(V) pathway in Electrical Infrastructure Construction",
    qualificationType: "national_certificate_vocational",
    route: "tvet",
    nqfLevel: 4,
    durationYears: 3,
    campus: null,
    deliveryModes: ["contact"],
    fieldTags: ["electrical_engineering", "artisan"],
    interestTags: ["machines", "hands_on", "design_and_construction"],
    minimumAps: null,
    apsMethodId: "general-demo",
    subjectRequirements: [],
    recommendedSubjects: ["mathematics", "physical-sciences"],
    admissionAssessment: "provider_confirmation_required",
    extendedProgrammeAvailable: false,
    relatedCareerIds: ["electrician", "instrumentation-technician"],
    alternativeProgrammeIds: ["occupational-millwright-pathway-demo"],
    applicationOpeningDate: "2027-08-01",
    applicationClosingDate: "2027-11-30",
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("Northern Cape Urban TVET College"),
  },
  {
    id: "ncrtvet-ncv-engineering-related-design-demo",
    slug: "ncv-engineering-related-design-demonstration",
    institutionId: "northern-cape-rural-tvet",
    faculty: "Engineering Studies",
    name: "NC(V) pathway in Engineering and Related Design",
    qualificationType: "national_certificate_vocational",
    route: "tvet",
    nqfLevel: 4,
    durationYears: 3,
    campus: null,
    deliveryModes: ["contact"],
    fieldTags: ["mechanical_engineering", "artisan"],
    interestTags: ["machines", "hands_on", "design_and_construction"],
    minimumAps: null,
    apsMethodId: "general-demo",
    subjectRequirements: [],
    recommendedSubjects: [
      "mathematics",
      "technical-mathematics",
      "mechanical-technology",
    ],
    admissionAssessment: "provider_confirmation_required",
    extendedProgrammeAvailable: false,
    relatedCareerIds: ["millwright", "boilermaker", "mechanical-engineer"],
    alternativeProgrammeIds: [
      "occupational-millwright-pathway-demo",
      "occupational-boilermaker-pathway-demo",
    ],
    applicationOpeningDate: "2027-08-01",
    applicationClosingDate: "2027-11-30",
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("Northern Cape Rural TVET College"),
  },
  {
    id: "occupational-millwright-pathway-demo",
    slug: "millwright-apprenticeship-pathway-demonstration",
    institutionId: "provider-to-confirm",
    faculty: "Occupational training",
    name: "Millwright apprenticeship or occupational certificate pathway",
    qualificationType: "apprenticeship",
    route: "apprenticeship",
    nqfLevel: null,
    durationYears: null,
    campus: null,
    deliveryModes: ["work_based", "blended"],
    fieldTags: ["mechanical_engineering", "electrical_engineering", "artisan"],
    interestTags: ["machines", "hands_on"],
    minimumAps: null,
    apsMethodId: "general-demo",
    subjectRequirements: [],
    recommendedSubjects: [
      "mathematics",
      "technical-mathematics",
      "physical-sciences",
      "electrical-technology",
      "mechanical-technology",
    ],
    admissionAssessment: "provider_confirmation_required",
    extendedProgrammeAvailable: false,
    relatedCareerIds: ["millwright", "instrumentation-technician"],
    alternativeProgrammeIds: [
      "ncrtvet-ncv-engineering-related-design-demo",
      "ncutvet-ncv-electrical-infrastructure-demo",
    ],
    applicationOpeningDate: null,
    applicationClosingDate: null,
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("Relevant SETA, QCTO, employer, or training provider"),
  },
  {
    id: "occupational-boilermaker-pathway-demo",
    slug: "boilermaker-apprenticeship-pathway-demonstration",
    institutionId: "provider-to-confirm",
    faculty: "Occupational training",
    name: "Boilermaker apprenticeship or occupational certificate pathway",
    qualificationType: "apprenticeship",
    route: "apprenticeship",
    nqfLevel: null,
    durationYears: null,
    campus: null,
    deliveryModes: ["work_based", "blended"],
    fieldTags: ["mining", "mechanical_engineering", "artisan"],
    interestTags: ["machines", "hands_on"],
    minimumAps: null,
    apsMethodId: "general-demo",
    subjectRequirements: [],
    recommendedSubjects: ["mathematics", "mechanical-technology"],
    admissionAssessment: "provider_confirmation_required",
    extendedProgrammeAvailable: false,
    relatedCareerIds: ["boilermaker", "mineral-processing-technician"],
    alternativeProgrammeIds: ["ncrtvet-ncv-engineering-related-design-demo"],
    applicationOpeningDate: null,
    applicationClosingDate: null,
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("Relevant SETA, QCTO, employer, or training provider"),
  },
  {
    id: "occupational-water-treatment-controller-demo",
    slug: "water-treatment-process-controller-pathway-demonstration",
    institutionId: "provider-to-confirm",
    faculty: "Occupational training",
    name: "Water Treatment Process Controller occupational pathway",
    qualificationType: "learnership",
    route: "learnership",
    nqfLevel: null,
    durationYears: null,
    campus: null,
    deliveryModes: ["work_based", "blended"],
    fieldTags: ["water", "environment"],
    interestTags: ["water_and_sanitation", "laboratory", "hands_on"],
    minimumAps: null,
    apsMethodId: "general-demo",
    subjectRequirements: [],
    recommendedSubjects: ["physical-sciences", "life-sciences", "geography"],
    admissionAssessment: "provider_confirmation_required",
    extendedProgrammeAvailable: false,
    relatedCareerIds: [
      "water-treatment-process-controller",
      "laboratory-technologist",
    ],
    alternativeProgrammeIds: ["up-bsc-physical-sciences-demo"],
    applicationOpeningDate: null,
    applicationClosingDate: null,
    internationalClosingDate: null,
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    thresholdNotice: DEMONSTRATION_DATA_NOTICE,
    source: pendingSource("Relevant municipality, water board, SETA, or provider"),
  },
];

export type CareerCategory =
  | "engineering"
  | "science"
  | "computing"
  | "mining_and_processing"
  | "water_and_sanitation"
  | "built_environment"
  | "artisan_and_trades";

export interface CareerSubjectSignal {
  subjectId: string;
  label: string;
  recommendedMark: number | null;
}

export interface CareerQualificationRoute {
  route: StudyRoute;
  description: string;
}

export interface Career {
  id: string;
  slug: string;
  name: string;
  category: CareerCategory;
  summary: string;
  workEnvironments: readonly string[];
  relevantSubjects: readonly CareerSubjectSignal[];
  qualificationRoutes: readonly CareerQualificationRoute[];
  relatedProgrammeIds: readonly string[];
  interestTags: readonly InterestTag[];
  skills: readonly string[];
  sectors: readonly string[];
  regulated: boolean | null;
  source: SourceMetadata;
}

const careerSource = pendingSource(
  "CourseCompass editorial catalogue",
  "Demonstration career pathway content — occupational details require review",
);

export const careers: readonly Career[] = [
  {
    id: "chemical-engineer",
    slug: "chemical-engineer",
    name: "Chemical Engineer",
    category: "engineering",
    summary:
      "Designs and improves processes that turn raw materials into useful products safely and efficiently.",
    workEnvironments: ["Process plants", "Laboratories", "Design offices"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 65 },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 65,
      },
    ],
    qualificationRoutes: [
      {
        route: "university",
        description: "Engineering degree followed by supervised professional development.",
      },
      {
        route: "university_of_technology",
        description: "Process or chemical engineering diploma route into technical roles.",
      },
    ],
    relatedProgrammeIds: [
      "wits-beng-chemical-engineering-demo",
      "up-bsc-physical-sciences-demo",
    ],
    interestTags: ["mathematical_problem_solving", "laboratory"],
    skills: ["Process analysis", "Safety thinking", "Problem solving"],
    sectors: ["Chemicals", "Energy", "Food processing", "Mining"],
    regulated: true,
    source: careerSource,
  },
  {
    id: "process-engineer",
    slug: "process-engineer",
    name: "Process Engineer",
    category: "engineering",
    summary:
      "Improves production systems, resource use, quality, safety, and plant performance.",
    workEnvironments: ["Processing plants", "Control rooms", "Project offices"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 60 },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 60,
      },
    ],
    qualificationRoutes: [
      {
        route: "university",
        description: "Chemical, metallurgical, industrial, or related engineering degree.",
      },
      {
        route: "university_of_technology",
        description: "Engineering diploma and workplace experience into process roles.",
      },
    ],
    relatedProgrammeIds: [
      "wits-beng-chemical-engineering-demo",
      "uj-diploma-mining-engineering-demo",
    ],
    interestTags: ["mathematical_problem_solving", "machines", "laboratory"],
    skills: ["Systems thinking", "Data interpretation", "Continuous improvement"],
    sectors: ["Mineral processing", "Manufacturing", "Water", "Energy"],
    regulated: null,
    source: careerSource,
  },
  {
    id: "mining-engineer",
    slug: "mining-engineer",
    name: "Mining Engineer",
    category: "engineering",
    summary:
      "Plans safe, efficient ways to extract mineral resources and coordinate mining operations.",
    workEnvironments: ["Mine sites", "Planning offices", "Underground or open-pit operations"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 60 },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 60,
      },
      { subjectId: "geography", label: "Geography", recommendedMark: null },
    ],
    qualificationRoutes: [
      {
        route: "university",
        description: "Mining engineering degree route.",
      },
      {
        route: "university_of_technology",
        description: "Mining engineering diploma route into technical and production roles.",
      },
    ],
    relatedProgrammeIds: ["uj-diploma-mining-engineering-demo"],
    interestTags: ["mining_and_earth", "field_work", "machines"],
    skills: ["Planning", "Risk management", "Technical communication"],
    sectors: ["Mining", "Consulting", "Equipment and services"],
    regulated: true,
    source: careerSource,
  },
  {
    id: "mechanical-engineer",
    slug: "mechanical-engineer",
    name: "Mechanical Engineer",
    category: "engineering",
    summary:
      "Designs, analyses, and maintains machines, equipment, and mechanical systems.",
    workEnvironments: ["Design offices", "Workshops", "Plants and project sites"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 60 },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 60,
      },
      {
        subjectId: "engineering-graphics-and-design",
        label: "Engineering Graphics and Design",
        recommendedMark: null,
      },
    ],
    qualificationRoutes: [
      {
        route: "university",
        description: "Mechanical engineering degree route.",
      },
      {
        route: "university_of_technology",
        description: "Mechanical engineering diploma route into technician or technologist work.",
      },
      {
        route: "tvet",
        description: "Engineering studies can lead to practical mechanical roles and later progression.",
      },
    ],
    relatedProgrammeIds: ["ncrtvet-ncv-engineering-related-design-demo"],
    interestTags: ["machines", "mathematical_problem_solving", "design_and_construction"],
    skills: ["Design", "Modelling", "Fault finding"],
    sectors: ["Manufacturing", "Mining", "Energy", "Transport"],
    regulated: true,
    source: careerSource,
  },
  {
    id: "water-engineer",
    slug: "water-engineer",
    name: "Water Engineer",
    category: "engineering",
    summary:
      "Plans and improves water supply, treatment, drainage, and wastewater infrastructure.",
    workEnvironments: ["Municipal projects", "Treatment works", "Consulting offices", "Field sites"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 60 },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 55,
      },
      { subjectId: "geography", label: "Geography", recommendedMark: null },
    ],
    qualificationRoutes: [
      {
        route: "university",
        description: "Civil, environmental, or chemical engineering degree with water focus.",
      },
      {
        route: "university_of_technology",
        description: "Civil engineering diploma with water infrastructure experience.",
      },
    ],
    relatedProgrammeIds: [
      "uj-diploma-civil-engineering-demo",
      "wits-beng-chemical-engineering-demo",
    ],
    interestTags: ["water_and_sanitation", "design_and_construction", "field_work"],
    skills: ["Hydraulic reasoning", "Project planning", "Environmental awareness"],
    sectors: ["Municipal services", "Water boards", "Consulting", "Mining"],
    regulated: true,
    source: careerSource,
  },
  {
    id: "chemist",
    slug: "chemist",
    name: "Chemist",
    category: "science",
    summary:
      "Studies substances, reactions, and materials through laboratory and analytical work.",
    workEnvironments: ["Laboratories", "Quality teams", "Research facilities"],
    relevantSubjects: [
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 60,
      },
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 55 },
    ],
    qualificationRoutes: [
      { route: "university", description: "Chemistry or related science degree." },
      {
        route: "university_of_technology",
        description: "Analytical chemistry diploma into laboratory and quality roles.",
      },
    ],
    relatedProgrammeIds: [
      "up-bsc-physical-sciences-demo",
      "wits-beng-chemical-engineering-demo",
    ],
    interestTags: ["laboratory", "mathematical_problem_solving"],
    skills: ["Laboratory technique", "Analysis", "Careful documentation"],
    sectors: ["Research", "Mining laboratories", "Manufacturing", "Water quality"],
    regulated: null,
    source: careerSource,
  },
  {
    id: "geologist",
    slug: "geologist",
    name: "Geologist",
    category: "science",
    summary:
      "Investigates rocks, minerals, and earth processes to support exploration, mining, water, and environmental work.",
    workEnvironments: ["Field sites", "Core sheds", "Laboratories", "Offices"],
    relevantSubjects: [
      { subjectId: "geography", label: "Geography", recommendedMark: 55 },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 55,
      },
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 50 },
    ],
    qualificationRoutes: [
      { route: "university", description: "Geology, earth science, or geoscience degree." },
      {
        route: "university_of_technology",
        description: "Mining, surveying, or geology-related technical diploma route.",
      },
    ],
    relatedProgrammeIds: [
      "up-bsc-physical-sciences-demo",
      "uj-diploma-mining-engineering-demo",
    ],
    interestTags: ["mining_and_earth", "field_work", "laboratory"],
    skills: ["Observation", "Spatial reasoning", "Field recording"],
    sectors: ["Mining", "Exploration", "Groundwater", "Environmental consulting"],
    regulated: null,
    source: careerSource,
  },
  {
    id: "laboratory-technologist",
    slug: "laboratory-technologist",
    name: "Laboratory Technologist",
    category: "science",
    summary:
      "Performs testing, quality control, sample preparation, and instrument-based analysis.",
    workEnvironments: ["Industrial laboratories", "Water laboratories", "Research facilities"],
    relevantSubjects: [
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 50,
      },
      { subjectId: "life-sciences", label: "Life Sciences", recommendedMark: null },
    ],
    qualificationRoutes: [
      {
        route: "university_of_technology",
        description: "Laboratory, analytical chemistry, biotechnology, or related diploma.",
      },
      {
        route: "learnership",
        description: "Workplace laboratory learnership where an accredited route is available.",
      },
    ],
    relatedProgrammeIds: [
      "up-bsc-physical-sciences-demo",
      "occupational-water-treatment-controller-demo",
    ],
    interestTags: ["laboratory", "hands_on"],
    skills: ["Precision", "Instrument use", "Quality control"],
    sectors: ["Mining", "Water", "Food", "Chemicals"],
    regulated: null,
    source: careerSource,
  },
  {
    id: "data-scientist",
    slug: "data-scientist",
    name: "Data Scientist",
    category: "computing",
    summary:
      "Uses statistics, programming, and data to find patterns and support decisions.",
    workEnvironments: ["Technology teams", "Research groups", "Hybrid offices"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 60 },
      {
        subjectId: "information-technology",
        label: "Information Technology",
        recommendedMark: null,
      },
    ],
    qualificationRoutes: [
      { route: "university", description: "Data science, statistics, computing, or mathematics degree." },
      {
        route: "university_of_technology",
        description: "ICT diploma plus portfolio and data specialisation.",
      },
    ],
    relatedProgrammeIds: ["spu-bsc-data-science-demo"],
    interestTags: ["computing", "mathematical_problem_solving"],
    skills: ["Programming", "Statistics", "Communication"],
    sectors: ["Technology", "Finance", "Mining", "Public services"],
    regulated: false,
    source: careerSource,
  },
  {
    id: "software-developer",
    slug: "software-developer",
    name: "Software Developer",
    category: "computing",
    summary: "Builds and maintains software for websites, mobile apps, services, and devices.",
    workEnvironments: ["Technology teams", "Remote or hybrid work", "Product studios"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: null },
      {
        subjectId: "information-technology",
        label: "Information Technology",
        recommendedMark: null,
      },
    ],
    qualificationRoutes: [
      { route: "university", description: "Computer science or software engineering degree." },
      {
        route: "university_of_technology",
        description: "ICT diploma and practical software portfolio.",
      },
      {
        route: "learnership",
        description: "Accredited software development learnership with project practice.",
      },
    ],
    relatedProgrammeIds: ["spu-bsc-data-science-demo"],
    interestTags: ["computing", "mathematical_problem_solving", "design_and_construction"],
    skills: ["Programming", "Testing", "Teamwork"],
    sectors: ["Technology", "Finance", "Education", "Government"],
    regulated: false,
    source: careerSource,
  },
  {
    id: "mineral-processing-technician",
    slug: "mineral-processing-technician",
    name: "Mineral Processing Technician",
    category: "mining_and_processing",
    summary:
      "Supports the separation and recovery of valuable minerals using plant tests, sampling, and process monitoring.",
    workEnvironments: ["Processing plants", "Laboratories", "Control rooms"],
    relevantSubjects: [
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 50,
      },
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 50 },
    ],
    qualificationRoutes: [
      {
        route: "university_of_technology",
        description: "Metallurgy, mineral processing, or related engineering diploma.",
      },
      {
        route: "learnership",
        description: "Plant or mineral-processing learnership where accredited and available.",
      },
    ],
    relatedProgrammeIds: ["uj-diploma-mining-engineering-demo"],
    interestTags: ["mining_and_earth", "laboratory", "hands_on"],
    skills: ["Sampling", "Process monitoring", "Safety awareness"],
    sectors: ["Mining", "Metallurgy", "Minerals laboratories"],
    regulated: null,
    source: careerSource,
  },
  {
    id: "water-treatment-process-controller",
    slug: "water-treatment-process-controller",
    name: "Water Treatment Process Controller",
    category: "water_and_sanitation",
    summary:
      "Operates and monitors treatment processes that help make water safe and reliable.",
    workEnvironments: ["Water treatment works", "Control rooms", "Laboratories"],
    relevantSubjects: [
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: null,
      },
      { subjectId: "life-sciences", label: "Life Sciences", recommendedMark: null },
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: null },
    ],
    qualificationRoutes: [
      {
        route: "learnership",
        description: "Accredited water or wastewater process-control learnership.",
      },
      {
        route: "tvet",
        description: "Relevant engineering or water studies followed by workplace training.",
      },
      {
        route: "university_of_technology",
        description: "Water care or related diploma route into advanced technical roles.",
      },
    ],
    relatedProgrammeIds: ["occupational-water-treatment-controller-demo"],
    interestTags: ["water_and_sanitation", "hands_on", "laboratory"],
    skills: ["Process monitoring", "Sampling", "Record keeping"],
    sectors: ["Municipal water", "Water boards", "Industry", "Mining"],
    regulated: null,
    source: careerSource,
  },
  {
    id: "civil-engineering-technician",
    slug: "civil-engineering-technician",
    name: "Civil Engineering Technician",
    category: "built_environment",
    summary:
      "Supports the design, construction, inspection, and maintenance of roads, water systems, and structures.",
    workEnvironments: ["Construction sites", "Municipal projects", "Design offices"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: 50 },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: 50,
      },
      {
        subjectId: "engineering-graphics-and-design",
        label: "Engineering Graphics and Design",
        recommendedMark: null,
      },
    ],
    qualificationRoutes: [
      {
        route: "university_of_technology",
        description: "Civil engineering diploma with practical training.",
      },
      {
        route: "tvet",
        description: "Civil engineering and building construction route with progression options.",
      },
    ],
    relatedProgrammeIds: [
      "uj-diploma-civil-engineering-demo",
      "ncrtvet-ncv-engineering-related-design-demo",
    ],
    interestTags: ["design_and_construction", "field_work", "hands_on"],
    skills: ["Measurement", "Technical drawing", "Site coordination"],
    sectors: ["Construction", "Municipal services", "Consulting"],
    regulated: null,
    source: careerSource,
  },
  {
    id: "electrician",
    slug: "electrician",
    name: "Electrician",
    category: "artisan_and_trades",
    summary: "Installs, tests, repairs, and maintains electrical systems and equipment.",
    workEnvironments: ["Homes and buildings", "Plants", "Mines", "Construction sites"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: null },
      {
        subjectId: "electrical-technology",
        label: "Electrical Technology",
        recommendedMark: null,
      },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: null,
      },
    ],
    qualificationRoutes: [
      { route: "tvet", description: "Electrical studies followed by workplace learning and trade testing." },
      {
        route: "apprenticeship",
        description: "Employer-linked apprenticeship through an accredited provider.",
      },
    ],
    relatedProgrammeIds: [
      "ncutvet-ncv-electrical-infrastructure-demo",
      "occupational-millwright-pathway-demo",
    ],
    interestTags: ["hands_on", "machines"],
    skills: ["Fault finding", "Safe working", "Practical problem solving"],
    sectors: ["Construction", "Mining", "Manufacturing", "Energy"],
    regulated: true,
    source: careerSource,
  },
  {
    id: "millwright",
    slug: "millwright",
    name: "Millwright",
    category: "artisan_and_trades",
    summary:
      "Installs, maintains, and repairs combined mechanical and electrical plant equipment.",
    workEnvironments: ["Mines", "Factories", "Processing plants", "Workshops"],
    relevantSubjects: [
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: null },
      {
        subjectId: "electrical-technology",
        label: "Electrical Technology",
        recommendedMark: null,
      },
      {
        subjectId: "mechanical-technology",
        label: "Mechanical Technology",
        recommendedMark: null,
      },
    ],
    qualificationRoutes: [
      {
        route: "apprenticeship",
        description: "Accredited apprenticeship, workplace experience, and trade test route.",
      },
      {
        route: "tvet",
        description: "Relevant electrical and mechanical studies before workplace progression.",
      },
    ],
    relatedProgrammeIds: [
      "occupational-millwright-pathway-demo",
      "ncrtvet-ncv-engineering-related-design-demo",
    ],
    interestTags: ["machines", "hands_on"],
    skills: ["Fault finding", "Maintenance", "Mechanical and electrical reasoning"],
    sectors: ["Mining", "Manufacturing", "Food processing", "Energy"],
    regulated: true,
    source: careerSource,
  },
  {
    id: "boilermaker",
    slug: "boilermaker",
    name: "Boilermaker",
    category: "artisan_and_trades",
    summary:
      "Fabricates, assembles, and repairs metal structures, tanks, vessels, and plant components.",
    workEnvironments: ["Fabrication workshops", "Mines", "Plants", "Construction sites"],
    relevantSubjects: [
      {
        subjectId: "engineering-graphics-and-design",
        label: "Engineering Graphics and Design",
        recommendedMark: null,
      },
      {
        subjectId: "mechanical-technology",
        label: "Mechanical Technology",
        recommendedMark: null,
      },
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: null },
    ],
    qualificationRoutes: [
      {
        route: "apprenticeship",
        description: "Accredited apprenticeship and trade test route.",
      },
      {
        route: "tvet",
        description: "Engineering studies and practical fabrication preparation.",
      },
    ],
    relatedProgrammeIds: [
      "occupational-boilermaker-pathway-demo",
      "ncrtvet-ncv-engineering-related-design-demo",
    ],
    interestTags: ["hands_on", "machines"],
    skills: ["Fabrication", "Drawing interpretation", "Safe tool use"],
    sectors: ["Mining", "Construction", "Manufacturing", "Energy"],
    regulated: true,
    source: careerSource,
  },
  {
    id: "instrumentation-technician",
    slug: "instrumentation-technician",
    name: "Instrumentation Technician",
    category: "artisan_and_trades",
    summary:
      "Installs, calibrates, and maintains sensors and control instruments used in industrial processes.",
    workEnvironments: ["Processing plants", "Mines", "Water works", "Workshops"],
    relevantSubjects: [
      {
        subjectId: "electrical-technology",
        label: "Electrical Technology",
        recommendedMark: null,
      },
      { subjectId: "mathematics", label: "Mathematics", recommendedMark: null },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: null,
      },
    ],
    qualificationRoutes: [
      {
        route: "apprenticeship",
        description: "Instrumentation apprenticeship and trade test route.",
      },
      {
        route: "university_of_technology",
        description: "Electrical or control engineering diploma into instrumentation work.",
      },
    ],
    relatedProgrammeIds: [
      "ncutvet-ncv-electrical-infrastructure-demo",
      "occupational-millwright-pathway-demo",
    ],
    interestTags: ["machines", "hands_on", "computing"],
    skills: ["Calibration", "Fault finding", "Control-system reasoning"],
    sectors: ["Mining", "Water", "Manufacturing", "Energy"],
    regulated: true,
    source: careerSource,
  },
  {
    id: "environmental-scientist",
    slug: "environmental-scientist",
    name: "Environmental Scientist",
    category: "science",
    summary:
      "Studies environmental impacts and helps organisations manage land, water, waste, and ecosystems responsibly.",
    workEnvironments: ["Field sites", "Laboratories", "Consulting offices", "Communities"],
    relevantSubjects: [
      { subjectId: "geography", label: "Geography", recommendedMark: null },
      { subjectId: "life-sciences", label: "Life Sciences", recommendedMark: null },
      {
        subjectId: "physical-sciences",
        label: "Physical Sciences",
        recommendedMark: null,
      },
    ],
    qualificationRoutes: [
      {
        route: "university",
        description: "Environmental science, geography, ecology, or related degree.",
      },
      {
        route: "university_of_technology",
        description: "Environmental management or related diploma route.",
      },
    ],
    relatedProgrammeIds: ["up-bsc-physical-sciences-demo"],
    interestTags: ["environment", "field_work", "laboratory"],
    skills: ["Field sampling", "Impact assessment", "Communication"],
    sectors: ["Mining", "Government", "Consulting", "Water"],
    regulated: null,
    source: careerSource,
  },
];

export type FundingOpportunityType =
  | "bursary"
  | "scholarship"
  | "learnership"
  | "apprenticeship"
  | "internship"
  | "graduate_programme"
  | "student_loan"
  | "financial_aid";

export type OpportunityStatus =
  | "verified"
  | "pending_verification"
  | "closed"
  | "recurring"
  | "archived";

export interface FundingOpportunity {
  id: string;
  slug: string;
  name: string;
  provider: string;
  opportunityType: FundingOpportunityType;
  fieldTags: readonly FieldTag[];
  eligibleInstitutionIds: readonly string[];
  citizenshipCriteria: string;
  academicRequirements: string;
  financialNeedRequirement: string;
  provinceRestrictions: readonly Province[];
  openingDate: string | null;
  closingDate: string | null;
  requiredDocuments: readonly string[];
  applicationUrl: string | null;
  listingStatus: OpportunityStatus;
  isActive: boolean;
  dataLabel: string;
  source: SourceMetadata;
}

export const fundingOpportunities: readonly FundingOpportunity[] = [
  {
    id: "nsfas-funding-route-demo",
    slug: "nsfas-funding-route-demonstration",
    name: "NSFAS funding route — confirm the current application cycle",
    provider: "National Student Financial Aid Scheme",
    opportunityType: "financial_aid",
    fieldTags: [
      "engineering",
      "physical_sciences",
      "computing",
      "mining",
      "water",
      "artisan",
    ],
    eligibleInstitutionIds: [],
    citizenshipCriteria: "Current citizenship or residency criteria must be confirmed.",
    academicRequirements: "Current progression and enrolment criteria must be confirmed.",
    financialNeedRequirement: "Current household-income rules must be confirmed.",
    provinceRestrictions: [],
    openingDate: "2027-09-01",
    closingDate: "2027-12-15",
    requiredDocuments: [
      "Identity and consent documents requested in the current cycle",
      "Current income or support evidence where required",
      "Proof of application or enrolment where required",
    ],
    applicationUrl: null,
    listingStatus: "pending_verification",
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("National Student Financial Aid Scheme"),
  },
  {
    id: "mqa-bursary-route-demo",
    slug: "mqa-bursary-route-demonstration",
    name: "Mining-sector bursary route — provider cycle to be verified",
    provider: "Mining Qualifications Authority",
    opportunityType: "bursary",
    fieldTags: ["mining", "geology", "metallurgy", "mineral_processing", "engineering"],
    eligibleInstitutionIds: [],
    citizenshipCriteria: "Current citizenship or residency criteria must be confirmed.",
    academicRequirements: "Current school and tertiary academic criteria must be confirmed.",
    financialNeedRequirement: "Provider criteria must be confirmed for the current cycle.",
    provinceRestrictions: [],
    openingDate: "2027-06-01",
    closingDate: "2027-09-30",
    requiredDocuments: [
      "Academic results",
      "Proof of institution application or registration where required",
      "Identity and supporting documents requested in the current cycle",
    ],
    applicationUrl: null,
    listingStatus: "pending_verification",
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("Mining Qualifications Authority"),
  },
  {
    id: "chemical-sector-bursary-route-demo",
    slug: "chemical-sector-bursary-route-demonstration",
    name: "Chemical and process-sector bursary route — cycle to be verified",
    provider: "Relevant chemical-industry education and training provider",
    opportunityType: "bursary",
    fieldTags: ["chemical_engineering", "physical_sciences", "water", "environment"],
    eligibleInstitutionIds: [],
    citizenshipCriteria: "Current citizenship or residency criteria must be confirmed.",
    academicRequirements: "Current programme and mark requirements must be confirmed.",
    financialNeedRequirement: "Provider criteria must be confirmed for the current cycle.",
    provinceRestrictions: [],
    openingDate: "2027-07-01",
    closingDate: "2027-10-31",
    requiredDocuments: ["Academic results", "Proof of application", "Motivation and supporting documents"],
    applicationUrl: null,
    listingStatus: "pending_verification",
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("Relevant SETA or bursary provider"),
  },
  {
    id: "artisan-apprenticeship-route-demo",
    slug: "artisan-apprenticeship-opportunity-demonstration",
    name: "Artisan apprenticeship opportunity — employer and intake to be confirmed",
    provider: "Accredited employer or training provider to be selected",
    opportunityType: "apprenticeship",
    fieldTags: ["artisan", "mining", "mechanical_engineering", "electrical_engineering"],
    eligibleInstitutionIds: [],
    citizenshipCriteria: "Employer and programme criteria must be confirmed.",
    academicRequirements: "Entry qualification and subject criteria vary by trade and intake.",
    financialNeedRequirement: "Not stated; confirm stipend and employment terms with the provider.",
    provinceRestrictions: [],
    openingDate: null,
    closingDate: null,
    requiredDocuments: ["Academic results", "CV", "Identity documents requested by the provider"],
    applicationUrl: null,
    listingStatus: "pending_verification",
    isActive: true,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("Relevant SETA, employer, or accredited training provider"),
  },
];

export interface ApplicationDeadline {
  id: string;
  title: string;
  institutionId: string | null;
  programmeId: string | null;
  opportunityId: string | null;
  academicYear: number;
  openingDate: string | null;
  closingDate: string | null;
  requiredDocuments: readonly string[];
  status: OpportunityStatus;
  dataLabel: string;
  source: SourceMetadata;
}

export const applicationDeadlines: readonly ApplicationDeadline[] = [
  {
    id: "wits-2027-demo-deadline",
    title: "Wits 2027 demonstration application window",
    institutionId: "wits",
    programmeId: "wits-beng-chemical-engineering-demo",
    opportunityId: null,
    academicYear: 2027,
    openingDate: "2027-04-01",
    closingDate: "2027-09-30",
    requiredDocuments: ["Latest academic results", "Identity details", "Programme-specific documents"],
    status: "pending_verification",
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("University of the Witwatersrand"),
  },
  {
    id: "up-2027-demo-deadline",
    title: "UP 2027 demonstration application window",
    institutionId: "up",
    programmeId: "up-bsc-physical-sciences-demo",
    opportunityId: null,
    academicYear: 2027,
    openingDate: "2027-04-01",
    closingDate: "2027-09-30",
    requiredDocuments: ["Latest academic results", "Identity details", "Programme-specific documents"],
    status: "pending_verification",
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("University of Pretoria"),
  },
  {
    id: "uj-2027-demo-deadline",
    title: "UJ 2027 demonstration application window",
    institutionId: "uj",
    programmeId: null,
    opportunityId: null,
    academicYear: 2027,
    openingDate: "2027-04-01",
    closingDate: "2027-10-31",
    requiredDocuments: ["Latest academic results", "Identity details", "Programme-specific documents"],
    status: "pending_verification",
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("University of Johannesburg"),
  },
  {
    id: "spu-2027-demo-deadline",
    title: "SPU 2027 demonstration application window",
    institutionId: "spu",
    programmeId: "spu-bsc-data-science-demo",
    opportunityId: null,
    academicYear: 2027,
    openingDate: "2027-04-01",
    closingDate: "2027-11-30",
    requiredDocuments: ["Latest academic results", "Identity details", "Programme-specific documents"],
    status: "pending_verification",
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("Sol Plaatje University"),
  },
  {
    id: "northern-cape-tvet-2027-demo-deadline",
    title: "Northern Cape TVET demonstration application window",
    institutionId: null,
    programmeId: "ncrtvet-ncv-engineering-related-design-demo",
    opportunityId: null,
    academicYear: 2027,
    openingDate: "2027-08-01",
    closingDate: "2027-11-30",
    requiredDocuments: ["Latest school results", "Identity details", "College-specific documents"],
    status: "pending_verification",
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("Relevant Northern Cape TVET college"),
  },
  {
    id: "mqa-2027-demo-deadline",
    title: "Mining bursary demonstration window",
    institutionId: null,
    programmeId: null,
    opportunityId: "mqa-bursary-route-demo",
    academicYear: 2027,
    openingDate: "2027-06-01",
    closingDate: "2027-09-30",
    requiredDocuments: ["Academic results", "Proof of application", "Current-cycle supporting documents"],
    status: "pending_verification",
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: pendingSource("Mining Qualifications Authority"),
  },
];

export type InterestQuestionKind =
  | "likert"
  | "single_choice"
  | "multi_choice"
  | "boolean";

export interface InterestQuestionOption {
  value: string;
  label: string;
}

export interface InterestQuestion {
  id: string;
  prompt: string;
  kind: InterestQuestionKind;
  interestTags: readonly InterestTag[];
  preferenceKey: "studyRoutes" | "willingToRelocate" | "provinces" | null;
  options: readonly InterestQuestionOption[];
}

export const interestQuestions: readonly InterestQuestion[] = [
  { id: "machines", prompt: "I enjoy understanding how machines work.", kind: "likert", interestTags: ["machines"], preferenceKey: null, options: [] },
  { id: "people", prompt: "I enjoy helping and working closely with people.", kind: "likert", interestTags: ["people"], preferenceKey: null, options: [] },
  { id: "mathematics", prompt: "I enjoy solving mathematical problems.", kind: "likert", interestTags: ["mathematical_problem_solving"], preferenceKey: null, options: [] },
  { id: "laboratory", prompt: "I would enjoy careful experiments or laboratory work.", kind: "likert", interestTags: ["laboratory"], preferenceKey: null, options: [] },
  { id: "computing", prompt: "I enjoy computers, data, or building software.", kind: "likert", interestTags: ["computing"], preferenceKey: null, options: [] },
  { id: "design", prompt: "I like designing, drawing, or planning how things are built.", kind: "likert", interestTags: ["design_and_construction"], preferenceKey: null, options: [] },
  { id: "mining", prompt: "Mining, rocks, minerals, or earth science interests me.", kind: "likert", interestTags: ["mining_and_earth"], preferenceKey: null, options: [] },
  { id: "environment", prompt: "I want my work to help protect the environment.", kind: "likert", interestTags: ["environment"], preferenceKey: null, options: [] },
  { id: "water", prompt: "Water supply, treatment, and sanitation interests me.", kind: "likert", interestTags: ["water_and_sanitation"], preferenceKey: null, options: [] },
  { id: "agriculture", prompt: "Agriculture, food systems, or plant and soil science interests me.", kind: "likert", interestTags: ["agriculture"], preferenceKey: null, options: [] },
  { id: "business", prompt: "I enjoy business ideas, planning, or entrepreneurship.", kind: "likert", interestTags: ["business"], preferenceKey: null, options: [] },
  { id: "hands-on", prompt: "I prefer practical, hands-on tasks.", kind: "likert", interestTags: ["hands_on"], preferenceKey: null, options: [] },
  { id: "field-work", prompt: "I would rather spend some time on site or outdoors than work only in an office.", kind: "likert", interestTags: ["field_work"], preferenceKey: null, options: [] },
  {
    id: "study-route",
    prompt: "Which study route would you prefer?",
    kind: "single_choice",
    interestTags: [],
    preferenceKey: "studyRoutes",
    options: [
      { value: "university", label: "University" },
      { value: "university_of_technology", label: "University of technology" },
      { value: "tvet", label: "TVET college" },
      { value: "either", label: "Show me any suitable route" },
    ],
  },
  {
    id: "relocate",
    prompt: "Would you consider relocating for study or workplace training?",
    kind: "boolean",
    interestTags: [],
    preferenceKey: "willingToRelocate",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
  },
  {
    id: "provinces",
    prompt: "Which provinces would you prefer?",
    kind: "multi_choice",
    interestTags: [],
    preferenceKey: "provinces",
    options: provinces.map((province) => ({ value: province, label: province })),
  },
];

export interface InterestAnswer {
  questionId: string;
  score: 1 | 2 | 3 | 4 | 5;
}

export type InterestProfile = Partial<Record<InterestTag, number>>;

export interface MatchPreferences {
  studyRoutes?: readonly StudyRoute[];
  provinces?: readonly Province[];
  institutionIds?: readonly string[];
  willingToRelocate?: boolean;
}

export interface ValidationIssue {
  path: string;
  code: "required" | "invalid_type" | "out_of_range" | "duplicate";
  message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normaliseText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function slugify(value: string): string {
  return normaliseText(value).replace(/\s+/g, "-");
}

const subjectAliasMap = new Map<string, NSCSubjectId>();

for (const subject of nscSubjects) {
  for (const alias of [subject.id, subject.name, subject.shortName, ...subject.aliases]) {
    subjectAliasMap.set(normaliseText(alias), subject.id);
  }
}

/** Returns a recognised NSC subject identifier, or null for a custom subject. */
export function normaliseSubjectId(value: string): NSCSubjectId | null {
  if (typeof value !== "string" || !value.trim()) return null;
  return subjectAliasMap.get(normaliseText(value)) ?? null;
}

/** Converts a subject label to a stable recognised or custom identifier. */
export function canonicalSubjectId(value: string): string {
  return normaliseSubjectId(value) ?? slugify(value);
}

export function getSubjectDefinition(value: string): NSCSubject | null {
  const subjectId = normaliseSubjectId(value);
  return subjectId
    ? nscSubjects.find((subject) => subject.id === subjectId) ?? null
    : null;
}

function subjectDisplayName(mark: SubjectMark): string {
  return (
    mark.subjectName?.trim() ||
    getSubjectDefinition(mark.subjectId)?.name ||
    mark.subjectId
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

export function isSubjectMarks(value: unknown): value is SubjectMark[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        isRecord(item) &&
        typeof item.subjectId === "string" &&
        item.subjectId.trim().length > 0 &&
        typeof item.mark === "number" &&
        Number.isFinite(item.mark) &&
        item.mark >= 0 &&
        item.mark <= 100 &&
        (item.subjectName === undefined || typeof item.subjectName === "string"),
    )
  );
}

export function validateSubjectMarks(value: unknown): ValidationIssue[] {
  if (!Array.isArray(value)) {
    return [{ path: "subjects", code: "invalid_type", message: "Subjects must be an array." }];
  }

  const issues: ValidationIssue[] = [];
  const seen = new Set<string>();

  value.forEach((item, index) => {
    if (!isRecord(item)) {
      issues.push({
        path: `subjects[${index}]`,
        code: "invalid_type",
        message: "Each subject must contain a subjectId and percentage mark.",
      });
      return;
    }

    if (typeof item.subjectId !== "string" || !item.subjectId.trim()) {
      issues.push({
        path: `subjects[${index}].subjectId`,
        code: "required",
        message: "Choose or enter a subject.",
      });
    } else {
      const id = canonicalSubjectId(item.subjectId);
      if (seen.has(id)) {
        issues.push({
          path: `subjects[${index}].subjectId`,
          code: "duplicate",
          message: "Each subject may only be entered once.",
        });
      }
      seen.add(id);
    }

    if (typeof item.mark !== "number" || !Number.isFinite(item.mark)) {
      issues.push({
        path: `subjects[${index}].mark`,
        code: "invalid_type",
        message: "Enter a numeric percentage mark.",
      });
    } else if (item.mark < 0 || item.mark > 100) {
      issues.push({
        path: `subjects[${index}].mark`,
        code: "out_of_range",
        message: "Marks must be between 0 and 100.",
      });
    }
  });

  return issues;
}

export function convertMarkToApsPoints(
  mark: number,
  bands: readonly PointBand[] = demonstrationNscPointBands,
): number {
  if (!Number.isFinite(mark) || mark < 0 || mark > 100) {
    throw new RangeError("A percentage mark must be a finite number between 0 and 100.");
  }

  const band = [...bands]
    .sort((left, right) => right.minimumPercentage - left.minimumPercentage)
    .find((candidate) => mark >= candidate.minimumPercentage);

  if (!band) {
    throw new RangeError("The configured APS bands do not cover this mark.");
  }

  return band.points;
}

export interface ApsCalculationInput {
  subjects: readonly SubjectMark[];
  methodId?: InstitutionApsMethodId | string;
  includeLifeOrientation?: boolean;
}

export type ApsExclusionReason =
  | "life_orientation_excluded"
  | "method_exclusion"
  | "outside_subject_count"
  | "duplicate_subject"
  | "invalid_subject"
  | "invalid_mark";

export interface ApsSubjectBreakdown {
  subjectId: string;
  subjectName: string;
  mark: number;
  points: number | null;
  reason: ApsExclusionReason | null;
}

export interface ApsResult {
  requestedMethodId: string;
  methodId: InstitutionApsMethodId;
  methodName: string;
  institutionId: string | null;
  score: number;
  totalPoints: number;
  maximumScore: number;
  includedSubjectCount: number;
  requiredSubjectCount: number;
  includeLifeOrientation: boolean;
  isComplete: boolean;
  includedSubjects: readonly ApsSubjectBreakdown[];
  excludedSubjects: readonly ApsSubjectBreakdown[];
  warnings: readonly string[];
  calculationExplanation: string;
  dataLabel: string;
  source: SourceMetadata;
  disclaimer: string;
}

export function isApsCalculationInput(value: unknown): value is ApsCalculationInput {
  return (
    isRecord(value) &&
    isSubjectMarks(value.subjects) &&
    (value.methodId === undefined || typeof value.methodId === "string") &&
    (value.includeLifeOrientation === undefined ||
      typeof value.includeLifeOrientation === "boolean")
  );
}

export function calculateAps(input: ApsCalculationInput): ApsResult {
  const requestedMethodId = input.methodId ?? "general-demo";
  const method =
    apsMethods.find((candidate) => candidate.id === requestedMethodId) ?? apsMethods[0];
  const includeLifeOrientation =
    input.includeLifeOrientation ?? method.includeLifeOrientation;
  const warnings: string[] = [DEMONSTRATION_DATA_NOTICE, ADMISSION_GUIDANCE_NOTICE];

  if (method.id !== requestedMethodId) {
    warnings.push(
      `APS method "${requestedMethodId}" was not found; the general demonstration method was used.`,
    );
  }

  const excludedSubjects: ApsSubjectBreakdown[] = [];
  const candidates: Array<ApsSubjectBreakdown & { originalIndex: number }> = [];
  const seen = new Set<string>();

  input.subjects.forEach((mark, originalIndex) => {
    const subjectId = canonicalSubjectId(mark.subjectId);
    const subjectName = subjectDisplayName(mark);

    if (!subjectId) {
      excludedSubjects.push({
        subjectId: mark.subjectId,
        subjectName,
        mark: mark.mark,
        points: null,
        reason: "invalid_subject",
      });
      return;
    }

    if (!Number.isFinite(mark.mark) || mark.mark < 0 || mark.mark > 100) {
      excludedSubjects.push({
        subjectId,
        subjectName,
        mark: mark.mark,
        points: null,
        reason: "invalid_mark",
      });
      return;
    }

    if (seen.has(subjectId)) {
      excludedSubjects.push({
        subjectId,
        subjectName,
        mark: mark.mark,
        points: convertMarkToApsPoints(mark.mark, method.pointBands),
        reason: "duplicate_subject",
      });
      warnings.push(`${subjectName} was entered more than once; only the first mark was used.`);
      return;
    }
    seen.add(subjectId);

    if (subjectId === "life-orientation" && !includeLifeOrientation) {
      excludedSubjects.push({
        subjectId,
        subjectName,
        mark: mark.mark,
        points: convertMarkToApsPoints(mark.mark, method.pointBands),
        reason: "life_orientation_excluded",
      });
      return;
    }

    if (method.exclusions.some((excluded) => canonicalSubjectId(excluded) === subjectId)) {
      excludedSubjects.push({
        subjectId,
        subjectName,
        mark: mark.mark,
        points: convertMarkToApsPoints(mark.mark, method.pointBands),
        reason: "method_exclusion",
      });
      return;
    }

    candidates.push({
      subjectId,
      subjectName,
      mark: mark.mark,
      points: convertMarkToApsPoints(mark.mark, method.pointBands),
      reason: null,
      originalIndex,
    });
  });

  candidates.sort(
    (left, right) =>
      (right.points ?? 0) - (left.points ?? 0) ||
      right.mark - left.mark ||
      left.originalIndex - right.originalIndex,
  );

  const includedSubjects = candidates
    .slice(0, method.includedSubjectCount)
    .map((subject) => ({
      subjectId: subject.subjectId,
      subjectName: subject.subjectName,
      mark: subject.mark,
      points: subject.points,
      reason: subject.reason,
    }));

  for (const subject of candidates.slice(method.includedSubjectCount)) {
    excludedSubjects.push({
      subjectId: subject.subjectId,
      subjectName: subject.subjectName,
      mark: subject.mark,
      points: subject.points,
      reason: "outside_subject_count",
    });
  }

  const score = includedSubjects.reduce(
    (total, subject) => total + (subject.points ?? 0),
    0,
  );
  const isComplete = includedSubjects.length === method.includedSubjectCount;

  if (!isComplete) {
    warnings.push(
      `Add ${method.includedSubjectCount - includedSubjects.length} more valid subject mark${
        method.includedSubjectCount - includedSubjects.length === 1 ? "" : "s"
      } for a complete comparison score.`,
    );
  }

  return {
    requestedMethodId,
    methodId: method.id,
    methodName: method.name,
    institutionId: method.institutionId,
    score,
    totalPoints: score,
    maximumScore: method.maximumScore,
    includedSubjectCount: includedSubjects.length,
    requiredSubjectCount: method.includedSubjectCount,
    includeLifeOrientation,
    isComplete,
    includedSubjects,
    excludedSubjects,
    warnings,
    calculationExplanation: `${method.explanation} ${
      includeLifeOrientation
        ? "Life Orientation was included for this scenario."
        : "Life Orientation was excluded."
    }`,
    dataLabel: DEMONSTRATION_LISTING_LABEL,
    source: method.source,
    disclaimer: ADMISSION_GUIDANCE_NOTICE,
  };
}

export function scoreInterestAnswers(
  answers: readonly InterestAnswer[],
): InterestProfile {
  const totals = new Map<InterestTag, { total: number; count: number }>();

  for (const answer of answers) {
    const question = interestQuestions.find(
      (candidate) => candidate.id === answer.questionId && candidate.kind === "likert",
    );
    if (!question || !Number.isFinite(answer.score) || answer.score < 1 || answer.score > 5) {
      continue;
    }

    const value = (answer.score - 1) * 25;
    for (const tag of question.interestTags) {
      const current = totals.get(tag) ?? { total: 0, count: 0 };
      totals.set(tag, { total: current.total + value, count: current.count + 1 });
    }
  }

  const profile: InterestProfile = {};
  for (const [tag, value] of totals) {
    profile[tag] = Math.round(value.total / value.count);
  }
  return profile;
}

export function isInterestProfile(value: unknown): value is InterestProfile {
  if (!isRecord(value)) return false;
  return Object.values(value).every(
    (score) =>
      typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= 100,
  );
}

export type EligibilityStatus =
  | "eligible"
  | "almost_eligible"
  | "alternative"
  | "not_eligible"
  | "unknown";

export type RequirementCheckStatus = "met" | "not_met" | "unknown";

export interface RequirementCheck {
  id: string;
  label: string;
  status: RequirementCheckStatus;
  currentValue: number | null;
  requiredValue: number | null;
  subjectId: string | null;
  detail: string;
}

export type EligibilityGapKind =
  | "aps_shortfall"
  | "subject_shortfall"
  | "missing_subject"
  | "incomplete_profile"
  | "provider_confirmation";

export interface EligibilityGap {
  kind: EligibilityGapKind;
  requirementId: string;
  label: string;
  currentValue: number | null;
  requiredValue: number | null;
  shortfall: number | null;
  explanation: string;
  action: string;
}

export interface GapAnalysis {
  apsResult: ApsResult;
  requirementsMet: readonly RequirementCheck[];
  requirementsNotMet: readonly RequirementCheck[];
  gaps: readonly EligibilityGap[];
  recommendations: readonly string[];
  warnings: readonly string[];
  hasRequiredData: boolean;
}

export interface AlternativePathway {
  id: string;
  type:
    | "related_programme"
    | "extended_programme"
    | "mark_improvement"
    | "provider_confirmation";
  programmeId: string | null;
  title: string;
  route: StudyRoute | null;
  reason: string;
  nextStep: string;
  dataLabel: string;
}

export interface MatchWeights {
  academicEligibility: number;
  interestAlignment: number;
  subjectAlignment: number;
  preferredStudyRoute: number;
  preferredLocation: number;
  fundingAvailability: number;
}

export const defaultMatchWeights: Readonly<MatchWeights> = {
  academicEligibility: 45,
  interestAlignment: 25,
  subjectAlignment: 15,
  preferredStudyRoute: 5,
  preferredLocation: 5,
  fundingAvailability: 5,
};

export interface ProgrammeMatchInput {
  subjects: readonly SubjectMark[];
  interests?: InterestProfile;
  interestAnswers?: readonly InterestAnswer[];
  preferences?: MatchPreferences;
  weights?: Partial<MatchWeights>;
  catalogue?: readonly Programme[];
  programmes?: readonly Programme[];
  nearApsThreshold?: number;
  nearSubjectThreshold?: number;
}

export interface ProgrammeAssessmentOptions {
  interests?: InterestProfile;
  interestAnswers?: readonly InterestAnswer[];
  preferences?: MatchPreferences;
  weights?: Partial<MatchWeights>;
  catalogue?: readonly Programme[];
  nearApsThreshold?: number;
  nearSubjectThreshold?: number;
}

export interface ProgrammeMatchResult {
  programmeId: string;
  programme: Programme;
  eligibilityStatus: EligibilityStatus;
  academicFitScore: number;
  interestFitScore: number;
  subjectFitScore: number;
  locationFitScore: number;
  pathwayFitScore: number;
  fundingFitScore: number;
  overallMatchScore: number;
  apsResult: ApsResult;
  requirementsMet: readonly RequirementCheck[];
  requirementsNotMet: readonly RequirementCheck[];
  gaps: readonly EligibilityGap[];
  warnings: readonly string[];
  recommendations: readonly string[];
  alternativePathways: readonly AlternativePathway[];
  explanations: readonly string[];
  dataLabel: string;
  disclaimer: string;
}

function isInterestAnswers(value: unknown): value is InterestAnswer[] {
  return (
    Array.isArray(value) &&
    value.every(
      (answer) =>
        isRecord(answer) &&
        typeof answer.questionId === "string" &&
        typeof answer.score === "number" &&
        Number.isInteger(answer.score) &&
        answer.score >= 1 &&
        answer.score <= 5,
    )
  );
}

function isMatchPreferences(value: unknown): value is MatchPreferences {
  if (!isRecord(value)) return false;
  return (
    (value.studyRoutes === undefined ||
      (Array.isArray(value.studyRoutes) &&
        value.studyRoutes.every((route) => typeof route === "string"))) &&
    (value.provinces === undefined ||
      (Array.isArray(value.provinces) &&
        value.provinces.every((province) => typeof province === "string"))) &&
    (value.institutionIds === undefined ||
      (Array.isArray(value.institutionIds) &&
        value.institutionIds.every((id) => typeof id === "string"))) &&
    (value.willingToRelocate === undefined ||
      typeof value.willingToRelocate === "boolean")
  );
}

export function isProgrammeMatchInput(value: unknown): value is ProgrammeMatchInput {
  return (
    isRecord(value) &&
    isSubjectMarks(value.subjects) &&
    (value.interests === undefined || isInterestProfile(value.interests)) &&
    (value.interestAnswers === undefined || isInterestAnswers(value.interestAnswers)) &&
    (value.preferences === undefined || isMatchPreferences(value.preferences)) &&
    (value.nearApsThreshold === undefined ||
      (typeof value.nearApsThreshold === "number" && value.nearApsThreshold >= 0)) &&
    (value.nearSubjectThreshold === undefined ||
      (typeof value.nearSubjectThreshold === "number" && value.nearSubjectThreshold >= 0))
  );
}

function validMarkMap(subjects: readonly SubjectMark[]): Map<string, SubjectMark> {
  const map = new Map<string, SubjectMark>();
  for (const subject of subjects) {
    if (
      typeof subject.subjectId === "string" &&
      subject.subjectId.trim() &&
      Number.isFinite(subject.mark) &&
      subject.mark >= 0 &&
      subject.mark <= 100
    ) {
      const id = canonicalSubjectId(subject.subjectId);
      if (!map.has(id)) map.set(id, { ...subject, subjectId: id });
    }
  }
  return map;
}

function bestRequirementMark(
  requirement: SubjectRequirement,
  marks: Map<string, SubjectMark>,
): SubjectMark | null {
  let best: SubjectMark | null = null;
  for (const option of requirement.subjectOptions) {
    const mark = marks.get(canonicalSubjectId(option));
    if (mark && (!best || mark.mark > best.mark)) best = mark;
  }
  return best;
}

export function analyseEligibilityGaps(
  programme: Programme,
  subjects: readonly SubjectMark[],
): GapAnalysis {
  const apsResult = calculateAps({ subjects, methodId: programme.apsMethodId });
  const marks = validMarkMap(subjects);
  const requirementsMet: RequirementCheck[] = [];
  const requirementsNotMet: RequirementCheck[] = [];
  const gaps: EligibilityGap[] = [];
  const recommendations: string[] = [];
  const warnings = [
    ...apsResult.warnings,
    programme.thresholdNotice,
    `The stored requirements for ${programme.name} are pending annual verification.`,
  ];

  if (programme.admissionAssessment === "provider_confirmation_required") {
    const detail =
      "This route uses provider-, qualification-, and intake-specific selection rather than the stored demonstration APS method.";
    requirementsNotMet.push({
      id: "provider-confirmation",
      label: "Provider entry requirements",
      status: "unknown",
      currentValue: null,
      requiredValue: null,
      subjectId: null,
      detail,
    });
    gaps.push({
      kind: "provider_confirmation",
      requirementId: "provider-confirmation",
      label: "Provider confirmation required",
      currentValue: null,
      requiredValue: null,
      shortfall: null,
      explanation: detail,
      action: "Confirm the current entry qualification, workplace component, and intake dates with an accredited provider.",
    });
  }

  if (programme.minimumAps !== null) {
    if (!apsResult.isComplete) {
      const detail = `A complete ${apsResult.methodName} comparison needs ${apsResult.requiredSubjectCount} included subjects.`;
      requirementsNotMet.push({
        id: "minimum-aps",
        label: "Minimum APS (demonstration)",
        status: "unknown",
        currentValue: apsResult.score,
        requiredValue: programme.minimumAps,
        subjectId: null,
        detail,
      });
      gaps.push({
        kind: "incomplete_profile",
        requirementId: "minimum-aps",
        label: "Complete academic profile",
        currentValue: apsResult.includedSubjectCount,
        requiredValue: apsResult.requiredSubjectCount,
        shortfall: apsResult.requiredSubjectCount - apsResult.includedSubjectCount,
        explanation: detail,
        action: "Add the missing subject marks before treating this comparison as an eligibility result.",
      });
    } else if (apsResult.score >= programme.minimumAps) {
      requirementsMet.push({
        id: "minimum-aps",
        label: "Minimum APS (demonstration)",
        status: "met",
        currentValue: apsResult.score,
        requiredValue: programme.minimumAps,
        subjectId: null,
        detail: `Your demonstration APS is ${apsResult.score}, compared with the stored demonstration threshold of ${programme.minimumAps}.`,
      });
    } else {
      const shortfall = programme.minimumAps - apsResult.score;
      const detail = `Your demonstration APS is ${apsResult.score}, which is ${shortfall} point${shortfall === 1 ? "" : "s"} below the stored demonstration threshold of ${programme.minimumAps}.`;
      requirementsNotMet.push({
        id: "minimum-aps",
        label: "Minimum APS (demonstration)",
        status: "not_met",
        currentValue: apsResult.score,
        requiredValue: programme.minimumAps,
        subjectId: null,
        detail,
      });
      gaps.push({
        kind: "aps_shortfall",
        requirementId: "minimum-aps",
        label: "APS improvement",
        currentValue: apsResult.score,
        requiredValue: programme.minimumAps,
        shortfall,
        explanation: detail,
        action: "Use the subject breakdown to identify marks that can move into a higher point band.",
      });
    }
  }

  for (const requirement of programme.subjectRequirements.filter(
    (candidate) => candidate.required,
  )) {
    const mark = bestRequirementMark(requirement, marks);
    if (!mark) {
      const options = requirement.subjectOptions
        .map((subject) => getSubjectDefinition(subject)?.name ?? subjectDisplayName({ subjectId: subject, mark: 0 }))
        .join(" or ");
      const detail = `${options} was not found in your academic profile.`;
      requirementsNotMet.push({
        id: requirement.id,
        label: requirement.label,
        status: "not_met",
        currentValue: null,
        requiredValue: requirement.minimumMark,
        subjectId: null,
        detail,
      });
      gaps.push({
        kind: "missing_subject",
        requirementId: requirement.id,
        label: requirement.label,
        currentValue: null,
        requiredValue: requirement.minimumMark,
        shortfall: null,
        explanation: detail,
        action: `Confirm whether the current programme accepts an alternative to ${options}.`,
      });
    } else if (mark.mark >= requirement.minimumMark) {
      requirementsMet.push({
        id: requirement.id,
        label: requirement.label,
        status: "met",
        currentValue: mark.mark,
        requiredValue: requirement.minimumMark,
        subjectId: mark.subjectId,
        detail: `${subjectDisplayName(mark)} is ${mark.mark}%, compared with the stored demonstration threshold of ${requirement.minimumMark}%.`,
      });
    } else {
      const shortfall = requirement.minimumMark - mark.mark;
      const detail = `${subjectDisplayName(mark)} is ${mark.mark}%, which is ${shortfall} percentage point${shortfall === 1 ? "" : "s"} below the stored demonstration threshold of ${requirement.minimumMark}%.`;
      requirementsNotMet.push({
        id: requirement.id,
        label: requirement.label,
        status: "not_met",
        currentValue: mark.mark,
        requiredValue: requirement.minimumMark,
        subjectId: mark.subjectId,
        detail,
      });
      gaps.push({
        kind: "subject_shortfall",
        requirementId: requirement.id,
        label: requirement.label,
        currentValue: mark.mark,
        requiredValue: requirement.minimumMark,
        shortfall,
        explanation: detail,
        action: `Prioritise ${subjectDisplayName(mark)}; a ${shortfall}-point improvement would reach this stored demonstration threshold.`,
      });
    }
  }

  for (const subjectId of programme.recommendedSubjects) {
    if (!marks.has(canonicalSubjectId(subjectId))) {
      const label = getSubjectDefinition(subjectId)?.name ?? subjectId;
      recommendations.push(
        `${label} is listed as useful preparation, but it is not treated as a required subject in this demonstration record.`,
      );
    }
  }

  for (const gap of gaps) recommendations.push(gap.action);

  const hasRequiredData =
    marks.size > 0 &&
    (programme.minimumAps === null || apsResult.isComplete) &&
    !gaps.some((gap) => gap.kind === "incomplete_profile");

  return {
    apsResult,
    requirementsMet,
    requirementsNotMet,
    gaps,
    recommendations: [...new Set(recommendations)],
    warnings: [...new Set(warnings)],
    hasRequiredData,
  };
}

export function buildAlternativePathways(
  programme: Programme,
  gaps: readonly EligibilityGap[],
  catalogue: readonly Programme[] = programmes,
): AlternativePathway[] {
  const alternatives: AlternativePathway[] = [];

  for (const alternativeId of programme.alternativeProgrammeIds) {
    const alternative = catalogue.find((candidate) => candidate.id === alternativeId);
    if (!alternative) continue;
    alternatives.push({
      id: `related-${alternative.id}`,
      type: "related_programme",
      programmeId: alternative.id,
      title: alternative.name,
      route: alternative.route,
      reason: `A related ${alternative.qualificationType.replaceAll("_", " ")} route that may use a different selection method.`,
      nextStep: "Compare the stored requirements, then confirm the current rules with the institution or provider.",
      dataLabel: alternative.dataLabel,
    });
  }

  if (programme.extendedProgrammeAvailable && gaps.length > 0) {
    alternatives.push({
      id: `extended-${programme.id}`,
      type: "extended_programme",
      programmeId: programme.id,
      title: `Ask about an extended route for ${programme.name}`,
      route: programme.route,
      reason: "The demonstration record flags an extended route, but its current availability and requirements are unverified.",
      nextStep: "Check the current prospectus and ask the faculty whether an extended curriculum option is open.",
      dataLabel: DEMONSTRATION_LISTING_LABEL,
    });
  }

  if (gaps.some((gap) => gap.kind === "aps_shortfall" || gap.kind === "subject_shortfall")) {
    alternatives.push({
      id: `improve-${programme.id}`,
      type: "mark_improvement",
      programmeId: null,
      title: "Mark-improvement plan",
      route: null,
      reason: "One or more stored demonstration thresholds are within view with targeted mark improvement.",
      nextStep: gaps
        .filter((gap) => gap.kind === "aps_shortfall" || gap.kind === "subject_shortfall")
        .map((gap) => gap.action)
        .join(" "),
      dataLabel: DEMONSTRATION_LISTING_LABEL,
    });
  }

  if (gaps.some((gap) => gap.kind === "provider_confirmation")) {
    alternatives.push({
      id: `confirm-${programme.id}`,
      type: "provider_confirmation",
      programmeId: programme.id,
      title: "Find a currently accredited provider or employer intake",
      route: programme.route,
      reason: "Apprenticeship, learnership, and occupational entry rules differ by provider and intake.",
      nextStep: "Confirm provider accreditation, qualification registration, entry criteria, workplace placement, costs, and stipend before applying.",
      dataLabel: DEMONSTRATION_LISTING_LABEL,
    });
  }

  return alternatives.slice(0, 6);
}

function roundedScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function mean(values: readonly number[], fallback: number): number {
  return values.length
    ? values.reduce((total, value) => total + value, 0) / values.length
    : fallback;
}

function interestFit(tags: readonly InterestTag[], profile: InterestProfile): number {
  return roundedScore(
    mean(
      tags
        .map((tag) => profile[tag])
        .filter((score): score is number => typeof score === "number"),
      50,
    ),
  );
}

function pathwayFit(route: StudyRoute, preferences?: MatchPreferences): number {
  if (!preferences?.studyRoutes?.length) return 70;
  return preferences.studyRoutes.includes(route) ? 100 : 25;
}

function locationFit(programme: Programme, preferences?: MatchPreferences): number {
  if (!preferences) return 70;
  if (preferences.institutionIds?.length) {
    return preferences.institutionIds.includes(programme.institutionId) ? 100 : 25;
  }
  if (!preferences.provinces?.length) return 70;
  const institution = institutions.find((candidate) => candidate.id === programme.institutionId);
  const provinceMatch = institution?.provinces.some((province) =>
    preferences.provinces?.includes(province),
  );
  return provinceMatch ? 100 : preferences.willingToRelocate ? 70 : 20;
}

function fundingFit(programme: Programme): number {
  const available = fundingOpportunities.some(
    (opportunity) =>
      opportunity.isActive &&
      opportunity.listingStatus !== "closed" &&
      opportunity.listingStatus !== "archived" &&
      opportunity.fieldTags.some((field) => programme.fieldTags.includes(field)) &&
      (!opportunity.eligibleInstitutionIds.length ||
        opportunity.eligibleInstitutionIds.includes(programme.institutionId)),
  );
  return available ? 85 : 45;
}

function mergedWeights(overrides?: Partial<MatchWeights>): MatchWeights {
  const candidate = { ...defaultMatchWeights, ...overrides };
  const total = Object.values(candidate).reduce(
    (sum, value) => sum + (Number.isFinite(value) && value >= 0 ? value : 0),
    0,
  );
  if (total === 0) return { ...defaultMatchWeights };
  return candidate;
}

function determineEligibilityStatus(
  programme: Programme,
  analysis: GapAnalysis,
  nearApsThreshold: number,
  nearSubjectThreshold: number,
): EligibilityStatus {
  if (programme.admissionAssessment === "provider_confirmation_required") {
    return "alternative";
  }
  if (!analysis.hasRequiredData) return "unknown";
  if (!analysis.gaps.length) return "eligible";

  const numericGaps = analysis.gaps.filter(
    (gap) => gap.kind === "aps_shortfall" || gap.kind === "subject_shortfall",
  );
  const isNear =
    numericGaps.length === analysis.gaps.length &&
    numericGaps.every((gap) =>
      gap.kind === "aps_shortfall"
        ? (gap.shortfall ?? Infinity) <= nearApsThreshold
        : (gap.shortfall ?? Infinity) <= nearSubjectThreshold,
    );

  return isNear ? "almost_eligible" : "not_eligible";
}

function academicFit(status: EligibilityStatus, gaps: readonly EligibilityGap[]): number {
  if (status === "eligible") return 100;
  if (status === "almost_eligible") return 78;
  if (status === "alternative") return 60;
  if (status === "unknown") return 35;
  const numericShortfall = gaps.reduce((total, gap) => total + (gap.shortfall ?? 10), 0);
  return roundedScore(Math.max(10, 55 - numericShortfall * 2));
}

function subjectFit(analysis: GapAnalysis): number {
  const subjectChecks = [...analysis.requirementsMet, ...analysis.requirementsNotMet].filter(
    (check) => check.id !== "minimum-aps" && check.id !== "provider-confirmation",
  );
  if (!subjectChecks.length) return 60;
  return roundedScore(
    (subjectChecks.filter((check) => check.status === "met").length /
      subjectChecks.length) *
      100,
  );
}

function overallProgrammeScore(
  scores: Omit<
    Record<keyof MatchWeights, number>,
    never
  >,
  weights: MatchWeights,
): number {
  const totalWeight = Object.values(weights).reduce((sum, value) => sum + value, 0);
  return roundedScore(
    (scores.academicEligibility * weights.academicEligibility +
      scores.interestAlignment * weights.interestAlignment +
      scores.subjectAlignment * weights.subjectAlignment +
      scores.preferredStudyRoute * weights.preferredStudyRoute +
      scores.preferredLocation * weights.preferredLocation +
      scores.fundingAvailability * weights.fundingAvailability) /
      totalWeight,
  );
}

export function explainEligibility(result: ProgrammeMatchResult): string[] {
  const explanations: string[] = [];
  if (result.eligibilityStatus === "eligible") {
    explanations.push(
      "You appear to meet every stored demonstration threshold for this programme. This is guidance only, not confirmed admission eligibility.",
    );
  } else if (result.eligibilityStatus === "almost_eligible") {
    explanations.push(
      "You are close to the stored demonstration thresholds; the gap analysis shows the marks to prioritise.",
    );
  } else if (result.eligibilityStatus === "alternative") {
    explanations.push(
      "This practical route needs provider-specific confirmation, so it is shown as an alternative pathway rather than a confirmed eligibility result.",
    );
  } else if (result.eligibilityStatus === "unknown") {
    explanations.push(
      "There is not enough academic information to make a complete comparison with the stored demonstration requirements.",
    );
  } else {
    explanations.push(
      "The stored demonstration data shows one or more gaps. The result is not a rejection; use the alternatives and improvement actions below.",
    );
  }

  explanations.push(...result.requirementsMet.slice(0, 3).map((check) => check.detail));
  explanations.push(...result.requirementsNotMet.slice(0, 3).map((check) => check.detail));
  return explanations;
}

export function assessProgrammeEligibility(
  programme: Programme,
  subjects: readonly SubjectMark[],
  options: ProgrammeAssessmentOptions = {},
): ProgrammeMatchResult {
  const analysis = analyseEligibilityGaps(programme, subjects);
  const nearApsThreshold = Math.max(0, options.nearApsThreshold ?? 2);
  const nearSubjectThreshold = Math.max(0, options.nearSubjectThreshold ?? 5);
  const eligibilityStatus = determineEligibilityStatus(
    programme,
    analysis,
    nearApsThreshold,
    nearSubjectThreshold,
  );
  const interests =
    options.interests ?? scoreInterestAnswers(options.interestAnswers ?? []);
  const academicFitScore = academicFit(eligibilityStatus, analysis.gaps);
  const interestFitScore = interestFit(programme.interestTags, interests);
  const subjectFitScore = subjectFit(analysis);
  const locationFitScore = locationFit(programme, options.preferences);
  const pathwayFitScore = pathwayFit(programme.route, options.preferences);
  const fundingFitScore = fundingFit(programme);
  const weights = mergedWeights(options.weights);
  const overallMatchScore = overallProgrammeScore(
    {
      academicEligibility: academicFitScore,
      interestAlignment: interestFitScore,
      subjectAlignment: subjectFitScore,
      preferredStudyRoute: pathwayFitScore,
      preferredLocation: locationFitScore,
      fundingAvailability: fundingFitScore,
    },
    weights,
  );

  const result: ProgrammeMatchResult = {
    programmeId: programme.id,
    programme,
    eligibilityStatus,
    academicFitScore,
    interestFitScore,
    subjectFitScore,
    locationFitScore,
    pathwayFitScore,
    fundingFitScore,
    overallMatchScore,
    apsResult: analysis.apsResult,
    requirementsMet: analysis.requirementsMet,
    requirementsNotMet: analysis.requirementsNotMet,
    gaps: analysis.gaps,
    warnings: analysis.warnings,
    recommendations: analysis.recommendations,
    alternativePathways: buildAlternativePathways(
      programme,
      analysis.gaps,
      options.catalogue ?? programmes,
    ),
    explanations: [],
    dataLabel: programme.dataLabel,
    disclaimer: ADMISSION_GUIDANCE_NOTICE,
  };

  return { ...result, explanations: explainEligibility(result) };
}

const eligibilityOrder: Readonly<Record<EligibilityStatus, number>> = {
  eligible: 5,
  almost_eligible: 4,
  alternative: 3,
  unknown: 2,
  not_eligible: 1,
};

export function matchProgrammes(input: ProgrammeMatchInput): ProgrammeMatchResult[] {
  const catalogue = input.catalogue ?? input.programmes ?? programmes;
  return catalogue
    .filter((programme) => programme.isActive)
    .map((programme) =>
      assessProgrammeEligibility(programme, input.subjects, {
        interests: input.interests,
        interestAnswers: input.interestAnswers,
        preferences: input.preferences,
        weights: input.weights,
        catalogue,
        nearApsThreshold: input.nearApsThreshold,
        nearSubjectThreshold: input.nearSubjectThreshold,
      }),
    )
    .sort(
      (left, right) =>
        eligibilityOrder[right.eligibilityStatus] - eligibilityOrder[left.eligibilityStatus] ||
        right.overallMatchScore - left.overallMatchScore ||
        left.programme.name.localeCompare(right.programme.name),
    );
}

export interface CareerMatchInput {
  subjects: readonly SubjectMark[];
  interests?: InterestProfile;
  interestAnswers?: readonly InterestAnswer[];
  preferences?: MatchPreferences;
  catalogue?: readonly Career[];
  careers?: readonly Career[];
}

export interface CareerMatchResult {
  careerId: string;
  career: Career;
  interestFitScore: number;
  subjectFitScore: number;
  pathwayFitScore: number;
  locationFitScore: number;
  overallMatchScore: number;
  matchedSubjects: readonly string[];
  missingHelpfulSubjects: readonly string[];
  reasons: readonly string[];
  cautions: readonly string[];
  relatedProgrammes: readonly Programme[];
  dataLabel: string;
}

export function isCareerMatchInput(value: unknown): value is CareerMatchInput {
  return (
    isRecord(value) &&
    isSubjectMarks(value.subjects) &&
    (value.interests === undefined || isInterestProfile(value.interests)) &&
    (value.interestAnswers === undefined || isInterestAnswers(value.interestAnswers)) &&
    (value.preferences === undefined || isMatchPreferences(value.preferences))
  );
}

function careerSubjectFit(
  career: Career,
  marks: Map<string, SubjectMark>,
): {
  score: number;
  matchedSubjects: string[];
  missingHelpfulSubjects: string[];
} {
  const scores: number[] = [];
  const matchedSubjects: string[] = [];
  const missingHelpfulSubjects: string[] = [];

  for (const signal of career.relevantSubjects) {
    const mark = marks.get(canonicalSubjectId(signal.subjectId));
    if (!mark) {
      scores.push(0);
      missingHelpfulSubjects.push(signal.label);
      continue;
    }
    matchedSubjects.push(signal.label);
    scores.push(
      signal.recommendedMark === null
        ? 80
        : Math.min(100, (mark.mark / signal.recommendedMark) * 100),
    );
  }

  return {
    score: roundedScore(mean(scores, 50)),
    matchedSubjects,
    missingHelpfulSubjects,
  };
}

function careerPathwayFit(career: Career, preferences?: MatchPreferences): number {
  if (!preferences?.studyRoutes?.length) return 70;
  return career.qualificationRoutes.some((qualification) =>
    preferences.studyRoutes?.includes(qualification.route),
  )
    ? 100
    : 25;
}

export function matchCareers(input: CareerMatchInput): CareerMatchResult[] {
  const catalogue = input.catalogue ?? input.careers ?? careers;
  const marks = validMarkMap(input.subjects);
  const interests =
    input.interests ?? scoreInterestAnswers(input.interestAnswers ?? []);

  return catalogue
    .map((career) => {
      const interestFitScore = interestFit(career.interestTags, interests);
      const subject = careerSubjectFit(career, marks);
      const pathwayFitScore = careerPathwayFit(career, input.preferences);
      const locationFitScore = input.preferences?.provinces?.length ? 75 : 70;
      const overallMatchScore = roundedScore(
        interestFitScore * 0.45 +
          subject.score * 0.35 +
          pathwayFitScore * 0.15 +
          locationFitScore * 0.05,
      );
      const reasons: string[] = [];
      const cautions: string[] = [];

      if (interestFitScore >= 70) {
        reasons.push("Your interest answers align strongly with the day-to-day themes of this career.");
      } else if (!Object.keys(interests).length) {
        cautions.push("Complete the short interest questions for a more personal career ranking.");
      }
      if (subject.matchedSubjects.length) {
        reasons.push(`Your profile includes helpful subjects: ${subject.matchedSubjects.join(", ")}.`);
      }
      if (pathwayFitScore === 100) {
        reasons.push("At least one common qualification route matches your preferred study route.");
      }
      if (subject.missingHelpfulSubjects.length) {
        cautions.push(
          `${subject.missingHelpfulSubjects.join(", ")} may be useful preparation, but this career match is not an admission decision.`,
        );
      }
      cautions.push(
        "Career and qualification details are demonstration guidance pending occupational and provider review.",
      );

      return {
        careerId: career.id,
        career,
        interestFitScore,
        subjectFitScore: subject.score,
        pathwayFitScore,
        locationFitScore,
        overallMatchScore,
        matchedSubjects: subject.matchedSubjects,
        missingHelpfulSubjects: subject.missingHelpfulSubjects,
        reasons,
        cautions,
        relatedProgrammes: career.relatedProgrammeIds
          .map((id) => programmes.find((programme) => programme.id === id))
          .filter((programme): programme is Programme => Boolean(programme)),
        dataLabel: DEMONSTRATION_LISTING_LABEL,
      };
    })
    .sort(
      (left, right) =>
        right.overallMatchScore - left.overallMatchScore ||
        left.career.name.localeCompare(right.career.name),
    );
}

function includesQuery(query: string, values: readonly (string | null | undefined)[]): boolean {
  const needle = normaliseText(query);
  if (!needle) return true;
  return normaliseText(values.filter(Boolean).join(" ")).includes(needle);
}

export interface ProgrammeSearchFilters {
  institutionId?: string;
  province?: Province;
  qualificationType?: QualificationType;
  route?: StudyRoute;
  field?: FieldTag;
  maximumAps?: number;
  mathematicsRequired?: boolean;
  physicalSciencesRequired?: boolean;
  extendedOnly?: boolean;
  deliveryMode?: DeliveryMode;
}

export function searchProgrammes(
  query = "",
  filters: ProgrammeSearchFilters = {},
  catalogue: readonly Programme[] = programmes,
): Programme[] {
  return catalogue.filter((programme) => {
    const institution = institutions.find(
      (candidate) => candidate.id === programme.institutionId,
    );
    const subjectOptions = programme.subjectRequirements.flatMap(
      (requirement) => requirement.subjectOptions,
    );

    return (
      programme.isActive &&
      includesQuery(query, [
        programme.name,
        programme.faculty,
        programme.campus,
        institution?.name,
        institution?.abbreviation,
        ...programme.fieldTags,
      ]) &&
      (!filters.institutionId || programme.institutionId === filters.institutionId) &&
      (!filters.province || institution?.provinces.includes(filters.province)) &&
      (!filters.qualificationType ||
        programme.qualificationType === filters.qualificationType) &&
      (!filters.route || programme.route === filters.route) &&
      (!filters.field || programme.fieldTags.includes(filters.field)) &&
      (filters.maximumAps === undefined ||
        programme.minimumAps === null ||
        programme.minimumAps <= filters.maximumAps) &&
      (filters.mathematicsRequired === undefined ||
        subjectOptions.includes("mathematics") === filters.mathematicsRequired) &&
      (filters.physicalSciencesRequired === undefined ||
        subjectOptions.includes("physical-sciences") ===
          filters.physicalSciencesRequired) &&
      (!filters.extendedOnly || programme.extendedProgrammeAvailable) &&
      (!filters.deliveryMode || programme.deliveryModes.includes(filters.deliveryMode))
    );
  });
}

export interface CareerSearchFilters {
  category?: CareerCategory;
  route?: StudyRoute;
  subjectId?: string;
  interestTag?: InterestTag;
}

export function searchCareers(
  query = "",
  filters: CareerSearchFilters = {},
  catalogue: readonly Career[] = careers,
): Career[] {
  return catalogue.filter(
    (career) =>
      includesQuery(query, [
        career.name,
        career.summary,
        career.category,
        ...career.workEnvironments,
        ...career.skills,
        ...career.sectors,
      ]) &&
      (!filters.category || career.category === filters.category) &&
      (!filters.route ||
        career.qualificationRoutes.some((route) => route.route === filters.route)) &&
      (!filters.subjectId ||
        career.relevantSubjects.some(
          (subject) =>
            canonicalSubjectId(subject.subjectId) ===
            canonicalSubjectId(filters.subjectId ?? ""),
        )) &&
      (!filters.interestTag || career.interestTags.includes(filters.interestTag)),
  );
}

export interface InstitutionSearchFilters {
  type?: InstitutionType;
  province?: Province;
  route?: StudyRoute;
}

export function searchInstitutions(
  query = "",
  filters: InstitutionSearchFilters = {},
  catalogue: readonly Institution[] = institutions,
): Institution[] {
  return catalogue.filter(
    (institution) =>
      includesQuery(query, [
        institution.name,
        institution.abbreviation,
        institution.type,
        ...institution.provinces,
      ]) &&
      (!filters.type || institution.type === filters.type) &&
      (!filters.province || institution.provinces.includes(filters.province)) &&
      (!filters.route || institution.routes.includes(filters.route)),
  );
}

export interface FundingSearchFilters {
  opportunityType?: FundingOpportunityType;
  field?: FieldTag;
  province?: Province;
  institutionId?: string;
  includeClosed?: boolean;
}

export function searchFunding(
  query = "",
  filters: FundingSearchFilters = {},
  catalogue: readonly FundingOpportunity[] = fundingOpportunities,
): FundingOpportunity[] {
  return catalogue.filter(
    (opportunity) =>
      (filters.includeClosed ||
        (opportunity.isActive &&
          opportunity.listingStatus !== "closed" &&
          opportunity.listingStatus !== "archived")) &&
      includesQuery(query, [
        opportunity.name,
        opportunity.provider,
        opportunity.opportunityType,
        ...opportunity.fieldTags,
      ]) &&
      (!filters.opportunityType ||
        opportunity.opportunityType === filters.opportunityType) &&
      (!filters.field || opportunity.fieldTags.includes(filters.field)) &&
      (!filters.province ||
        !opportunity.provinceRestrictions.length ||
        opportunity.provinceRestrictions.includes(filters.province)) &&
      (!filters.institutionId ||
        !opportunity.eligibleInstitutionIds.length ||
        opportunity.eligibleInstitutionIds.includes(filters.institutionId)),
  );
}

export type DeadlineState = "upcoming" | "open" | "closed" | "date_unconfirmed";

function isIsoDate(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

/** Deterministic deadline state: the caller supplies the YYYY-MM-DD comparison date. */
export function getDeadlineState(
  deadline: Pick<ApplicationDeadline, "openingDate" | "closingDate">,
  asOfDate: string,
): DeadlineState {
  if (!isIsoDate(asOfDate) || !isIsoDate(deadline.closingDate)) {
    return "date_unconfirmed";
  }
  if (asOfDate > deadline.closingDate) return "closed";
  if (isIsoDate(deadline.openingDate) && asOfDate < deadline.openingDate) {
    return "upcoming";
  }
  return "open";
}

export interface DeadlineSearchFilters {
  institutionId?: string;
  academicYear?: number;
  state?: DeadlineState;
  asOfDate?: string;
  includeArchived?: boolean;
}

export function searchApplicationDeadlines(
  query = "",
  filters: DeadlineSearchFilters = {},
  catalogue: readonly ApplicationDeadline[] = applicationDeadlines,
): ApplicationDeadline[] {
  return catalogue
    .filter((deadline) => {
      const institution = institutions.find(
        (candidate) => candidate.id === deadline.institutionId,
      );
      const programme = programmes.find(
        (candidate) => candidate.id === deadline.programmeId,
      );
      const opportunity = fundingOpportunities.find(
        (candidate) => candidate.id === deadline.opportunityId,
      );
      const state = filters.asOfDate
        ? getDeadlineState(deadline, filters.asOfDate)
        : null;

      return (
        (filters.includeArchived || deadline.status !== "archived") &&
        includesQuery(query, [
          deadline.title,
          institution?.name,
          programme?.name,
          opportunity?.name,
        ]) &&
        (!filters.institutionId || deadline.institutionId === filters.institutionId) &&
        (!filters.academicYear || deadline.academicYear === filters.academicYear) &&
        (!filters.state || state === filters.state)
      );
    })
    .sort((left, right) =>
      (left.closingDate ?? "9999-12-31").localeCompare(
        right.closingDate ?? "9999-12-31",
      ),
    );
}

export const searchDeadlines = searchApplicationDeadlines;

export function findProgramme(idOrSlug: string): Programme | null {
  return (
    programmes.find(
      (programme) => programme.id === idOrSlug || programme.slug === idOrSlug,
    ) ?? null
  );
}

export function findCareer(idOrSlug: string): Career | null {
  return (
    careers.find((career) => career.id === idOrSlug || career.slug === idOrSlug) ??
    null
  );
}

export function findInstitution(idOrSlug: string): Institution | null {
  return (
    institutions.find(
      (institution) => institution.id === idOrSlug || institution.slug === idOrSlug,
    ) ?? null
  );
}
