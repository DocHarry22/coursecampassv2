import {
  canonicalSubjectId,
  getSubjectDefinition,
  type SubjectMark,
} from "./coursecompass";

export type RuleConfidence = "verified" | "pending_verification";
export type ScoreFormula =
  | "wits_special_aps"
  | "nsc_six_banded"
  | "nsc_fundamentals_plus_best"
  | "ufs_ap"
  | "raw_percentage_six"
  | "stellenbosch_engineering"
  | "stellenbosch_science"
  | "rhodes_continuous"
  | "cut_ap"
  | "cput_method_2"
  | "no_universal_score";

export interface OfficialSource {
  title: string;
  organisation: string;
  url: string;
  pageOrSection: string;
  academicYear: number | null;
  lastVerifiedAt: string;
}

// Editorial policy: a source check older than 90 days must be reviewed again.
export function admissionSourceStatus(source: OfficialSource, now = new Date()): "checked" | "review_due" {
  const checked = Date.parse(source.lastVerifiedAt + "T00:00:00Z");
  return Number.isFinite(checked) && now.getTime() >= checked && now.getTime() - checked <= 90 * 86400000 ? "checked" : "review_due";
}

export interface AdmissionScoreRule {
  id: string;
  institutionId: string;
  institutionName: string;
  abbreviation: string;
  scoreName: string;
  formula: ScoreFormula;
  confidence: RuleConfidence;
  isGeneral: boolean;
  maximumScore: number | null;
  maximumIsInferred?: boolean;
  includeLifeOrientation: boolean;
  subjectCount: number | null;
  summary: string;
  notes: readonly string[];
  source: OfficialSource;
}

export interface ScoreBreakdownItem {
  subjectId: string;
  subjectName: string;
  mark: number;
  points: number;
  included: boolean;
  note: string;
}

export interface AdmissionScoreResult {
  rule: AdmissionScoreRule;
  score: number | null;
  maximumScore: number | null;
  isComplete: boolean;
  breakdown: readonly ScoreBreakdownItem[];
  warnings: readonly string[];
  explanation: string;
}

const verifiedAt = "2026-07-12";

export const admissionScoreRules: readonly AdmissionScoreRule[] = [
  {
    id: "wits-aps-2027",
    institutionId: "wits",
    institutionName: "University of the Witwatersrand",
    abbreviation: "Wits",
    scoreName: "Wits APS",
    formula: "wits_special_aps",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 56,
    maximumIsInferred: true,
    includeLifeOrientation: true,
    subjectCount: 7,
    summary: "Best seven subjects including Life Orientation, with special scales for English, Mathematics and Life Orientation.",
    notes: [
      "Required faculty subjects must be included in the seven when assessing a programme.",
      "The mathematical maximum of 56 is inferred from the published tables; Wits does not quote it as a general maximum.",
      "The special Mathematics scale is not applied to Mathematical Literacy unless a programme and source explicitly allow it.",
    ],
    source: {
      title: "Entry requirements and Useful Contact Details for School Leavers",
      organisation: "University of the Witwatersrand",
      url: "https://www.wits.ac.za/undergraduate/entry-requirements/",
      pageOrSection: "Admission Points Score table; 2027 cycle guide p.2",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "up-aps-2027",
    institutionId: "up",
    institutionName: "University of Pretoria",
    abbreviation: "UP",
    scoreName: "UP APS",
    formula: "nsc_six_banded",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 42,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "Six recognised 20-credit subjects using the NSC 1–7 achievement scale; Life Orientation is excluded.",
    notes: ["Programme-specific English, Mathematics and Physical Sciences levels remain separate gates."],
    source: {
      title: "Engineering 5-Year Degree Programme — Minimum Requirements for 2027",
      organisation: "University of Pretoria",
      url: "https://www.up.ac.za/engineering-5-year-degree-programme/admission-5-year-programme-0",
      pageOrSection: "Minimum Requirements for 2027 and NSC/IEB rating table",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "uj-aps-2027",
    institutionId: "uj",
    institutionName: "University of Johannesburg",
    abbreviation: "UJ",
    scoreName: "UJ APS",
    formula: "nsc_six_banded",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 42,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "Sum of six NSC subject achievement ratings; Life Orientation is not counted.",
    notes: ["The prospectus says six subjects rather than best six, so this calculator does not use extra subjects to replace a lower required subject."],
    source: {
      title: "2027 Undergraduate Prospectus",
      organisation: "University of Johannesburg",
      url: "https://www.uj.ac.za/wp-content/uploads/2026/06/uj_undergrad_prospectus2027.pdf",
      pageOrSection: "How to determine your APS, printed p.15",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "uct-fps-2027",
    institutionId: "uct",
    institutionName: "University of Cape Town",
    abbreviation: "UCT",
    scoreName: "UCT Faculty Points Score (FPS)",
    formula: "raw_percentage_six",
    confidence: "verified",
    isGeneral: false,
    maximumScore: 600,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "Six NSC percentages, always including English and programme-required subjects; marks below 40 contribute zero and Life Orientation is excluded.",
    notes: ["Faculties define which required subjects must be included.", "Weighted Points Score (WPS) may add a disadvantage factor for eligible South African applicants; this tool reports FPS only."],
    source: {
      title: "Eligibility for admission — Calculating Admissions Points Score",
      organisation: "University of Cape Town",
      url: "https://uct.ac.za/students/applications-admission-requirements/eligibility-admission",
      pageOrSection: "Calculating Admissions Points Score; 2027 EBE requirements pp.1–2",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "stellenbosch-engineering-2027",
    institutionId: "stellenbosch",
    institutionName: "Stellenbosch University",
    abbreviation: "SU",
    scoreName: "Engineering selection score",
    formula: "stellenbosch_engineering",
    confidence: "verified",
    isGeneral: false,
    maximumScore: 800,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "Mathematics percentage + Physical Sciences percentage + six times the average of the best six matric subjects excluding Life Orientation and Mathematical Literacy.",
    notes: ["Stellenbosch does not publish one institution-wide APS.", "Programme thresholds are selection thresholds and can change with demand."],
    source: {
      title: "Undergraduate Prospectus — NSC or IEB Certificate — 2027",
      organisation: "Stellenbosch University",
      url: "https://files.su.ac.za/public/undergraduate-maties/documents/2026-05/su-admissions-booklet-2027.pdf",
      pageOrSection: "Engineering selection, p.10",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "stellenbosch-science-2027",
    institutionId: "stellenbosch",
    institutionName: "Stellenbosch University",
    abbreviation: "SU",
    scoreName: "Science selection mark",
    formula: "stellenbosch_science",
    confidence: "verified",
    isGeneral: false,
    maximumScore: 100,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "Two times Mathematics plus five other subjects, divided by seven; one of the five must be English or Afrikaans and Life Orientation is excluded.",
    notes: ["The faculty’s numeric competitive selection threshold is not published in the short prospectus."],
    source: {
      title: "Undergraduate Prospectus — NSC or IEB Certificate — 2027",
      organisation: "Stellenbosch University",
      url: "https://files.su.ac.za/public/undergraduate-maties/documents/2026-05/su-admissions-booklet-2027.pdf",
      pageOrSection: "Science selection, p.13",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "nwu-aps-2027",
    institutionId: "nwu",
    institutionName: "North-West University",
    abbreviation: "NWU",
    scoreName: "NWU APS",
    formula: "nsc_fundamentals_plus_best",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 48,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "Two official languages and Mathematics or Mathematical Literacy, plus the next best three 20-credit subjects; Life Orientation is excluded.",
    notes: ["The 2027 prospectus says six best subjects, while the approved 2025 Admissions Policy specifies three compulsory subjects plus the next best three. This implementation follows the approved policy and exposes the discrepancy."],
    source: {
      title: "Admissions Policy (approved 13 March 2025)",
      organisation: "North-West University",
      url: "https://www.nwu.ac.za/sites/www.nwu.ac.za/files/files/i-governance-management/policy/2025/7P_7.1_Admissions-Policy-approved-Council-13-March-2025.pdf",
      pageOrSection: "Appendix 2, pp.8–9",
      academicYear: 2027,
      lastVerifiedAt: "2026-12-04",
    },
  },
  {
    id: "ufs-ap-2027",
    institutionId: "ufs",
    institutionName: "University of the Free State",
    abbreviation: "UFS",
    scoreName: "UFS AP",
    formula: "ufs_ap",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 49,
    includeLifeOrientation: true,
    subjectCount: 7,
    summary: "Six academic subject points plus one point when Life Orientation is 60% or higher.",
    notes: ["The prospectus does not specify how to select subjects when more than seven are presented."],
    source: {
      title: "Undergraduate Prospectus 2027",
      organisation: "University of the Free State",
      url: "https://www.ufs.ac.za/docs/librariesprovider44/prospectus/ug-prospectus-2027.pdf?sfvrsn=49a7fa20_3",
      pageOrSection: "Calculation of your Admission Point score, printed pp.50–51",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "ukzn-aps-2027",
    institutionId: "ukzn",
    institutionName: "University of KwaZulu-Natal",
    abbreviation: "UKZN",
    scoreName: "UKZN APS",
    formula: "nsc_fundamentals_plus_best",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 48,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "English, Mathematics or Mathematical Literacy, and the best four other approved subjects; Life Orientation and Mathematics Paper 3 are excluded.",
    notes: ["90–100% receives 8 points; the remaining NSC bands descend from 7 to 1."],
    source: {
      title: "Undergraduate Prospectus 2027",
      organisation: "University of KwaZulu-Natal",
      url: "https://applications.ukzn.ac.za/wp-content/uploads/2026/05/2027-Undergrad.pdf",
      pageOrSection: "APS calculation pp.16–18 and selection p.27",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "unisa-aps-current-pending",
    institutionId: "unisa",
    institutionName: "University of South Africa",
    abbreviation: "Unisa",
    scoreName: "Unisa APS",
    formula: "nsc_fundamentals_plus_best",
    confidence: "pending_verification",
    isGeneral: true,
    maximumScore: 42,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "English and five other subjects with programme-required subjects included; the explicit six-subject formula needs current-year confirmation against Unisa’s live calculator.",
    notes: ["Current qualification pages publish thresholds, but the explicit subject-count and Life Orientation formula is only plainly stated in older official material."],
    source: {
      title: "Official APS calculator",
      organisation: "University of South Africa",
      url: "https://myadmin.unisa.ac.za/services/aps-calculator-evaluator-app/",
      pageOrSection: "Live calculator; formula pending manual current-year validation",
      academicYear: 2026,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "mandela-as-2026",
    institutionId: "nelson-mandela",
    institutionName: "Nelson Mandela University",
    abbreviation: "Mandela University",
    scoreName: "Applicant Score (AS)",
    formula: "raw_percentage_six",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 600,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "Sum of six actual percentages, including Home Language, First Additional Language and the relevant Mathematics subject; Life Orientation is excluded.",
    notes: ["A seven-point equity adjustment can apply to qualifying Quintile 1–3 public-school applicants with Life Orientation at 50% or higher. This calculator does not infer school quintile."],
    source: {
      title: "2026 Mandela University Undergraduate Guide",
      organisation: "Nelson Mandela University",
      url: "https://publications.mandela.ac.za/publications/media/Store/documents/Prospective%20students/2026-MandelaUni-Undergraduate-Guide.pdf",
      pageOrSection: "How to calculate your Applicant Score, printed p.7",
      academicYear: 2026,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "rhodes-aps-2027",
    institutionId: "rhodes",
    institutionName: "Rhodes University",
    abbreviation: "Rhodes",
    scoreName: "Rhodes APS",
    formula: "rhodes_continuous",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 60,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "Divide each included percentage by ten and add six subjects, including English and required subjects; marks below 40 score zero and Life Orientation is excluded.",
    notes: ["The Rhodes portal labels the linked prospectus 2027 although the PDF filename carries 2026; this provenance is retained."],
    source: {
      title: "RU Ready! Undergraduate Prospectus (linked as 2027)",
      organisation: "Rhodes University",
      url: "https://www.ru.ac.za/admissiongateway/whyrhodes/",
      pageOrSection: "APS p.7; Science p.19",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "tut-aps-2027",
    institutionId: "tut",
    institutionName: "Tshwane University of Technology",
    abbreviation: "TUT",
    scoreName: "TUT APS",
    formula: "nsc_six_banded",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 42,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "NSC achievement points for six applicable subjects; Life Orientation and subjects at achievement level 1 are excluded.",
    notes: ["TUT does not publish one universal programme cutoff; each programme has subject and APS requirements."],
    source: {
      title: "General Information for First-Year Enrolment",
      organisation: "Tshwane University of Technology",
      url: "https://www.tut.ac.za/media/tshwane-interim/site-content/documents/General-Information-First-Year-Enrolment.pdf",
      pageOrSection: "APS table pp.4–5",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "cut-ap-2026",
    institutionId: "cut",
    institutionName: "Central University of Technology",
    abbreviation: "CUT",
    scoreName: "CUT AP",
    formula: "cut_ap",
    confidence: "verified",
    isGeneral: true,
    maximumScore: 49,
    includeLifeOrientation: true,
    subjectCount: 7,
    summary: "Best six subject points plus Life Orientation capped at one point; 90–100% receives 8 points.",
    notes: ["Current CUT pages expose programme-specific minimums; 0–29% is treated as zero in this calculator."],
    source: {
      title: "Admission Points (AP)",
      organisation: "Central University of Technology",
      url: "https://www.cut.ac.za/admission-points-ap",
      pageOrSection: "Official AP scale and course calculator",
      academicYear: 2026,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "cput-method2-current-pending",
    institutionId: "cput",
    institutionName: "Cape Peninsula University of Technology",
    abbreviation: "CPUT",
    scoreName: "CPUT Method 2",
    formula: "cput_method_2",
    confidence: "pending_verification",
    isGeneral: false,
    maximumScore: 60,
    includeLifeOrientation: false,
    subjectCount: 6,
    summary: "English + twice Mathematics + twice Physical Sciences + the next best subject, divided by ten.",
    notes: ["Current 2027 programme pages reference method labels and thresholds, but the accessible formula text comes from a prior official prospectus. Formula year and programme year must remain separate."],
    source: {
      title: "2027 Undergraduate application and programme prospectus hub",
      organisation: "Cape Peninsula University of Technology",
      url: "https://cput.ac.za/study-at-cput/undergraduate/apply/step-1",
      pageOrSection: "Programme-specific method references; formula pending current-year confirmation",
      academicYear: 2027,
      lastVerifiedAt: verifiedAt,
    },
  },
  {
    id: "tvet-college-specific-policy-2019",
    institutionId: "tvet-national",
    institutionName: "South African public TVET colleges",
    abbreviation: "TVET",
    scoreName: "College/programme eligibility",
    formula: "no_universal_score",
    confidence: "verified",
    isGeneral: true,
    maximumScore: null,
    includeLifeOrientation: false,
    subjectCount: null,
    summary: "There is no national TVET APS. Each College Council sets admission criteria and may develop its own points system; placement and programme prerequisites are separate.",
    notes: ["NC(V) entry can begin from Grade 9/AET4/GETC or equivalent NQF 1.", "Northern Cape Urban and Rural TVET publish programme entry levels but no current APS formula."],
    source: {
      title: "National Policy Framework on TVET College Student Admissions",
      organisation: "Department of Higher Education and Training",
      url: "https://www.gov.za/sites/default/files/gcis_document/201905/42496gov813r.pdf",
      pageOrSection: "Gazette 42496, paragraphs 24, 27.1 and 54–60, pp.8–9 and 14–15",
      academicYear: null,
      lastVerifiedAt: verifiedAt,
    },
  },
] as const;

const institutionSlugs: Readonly<Record<string, string>> = {
  wits: "university-of-the-witwatersrand",
  up: "university-of-pretoria",
  uj: "university-of-johannesburg",
  uct: "university-of-cape-town",
  stellenbosch: "stellenbosch-university",
  nwu: "north-west-university",
  ufs: "university-of-the-free-state",
  ukzn: "university-of-kwazulu-natal",
  unisa: "university-of-south-africa",
  "nelson-mandela": "nelson-mandela-university",
  rhodes: "rhodes-university",
  tut: "tshwane-university-of-technology",
  cut: "central-university-of-technology",
  cput: "cape-peninsula-university-of-technology",
  "tvet-national": "public-tvet-colleges-south-africa",
};

export const admissionRuleInstitutions = Array.from(
  new Map(
    admissionScoreRules.map((rule) => [
      rule.institutionId,
      {
        id: rule.institutionId,
        slug: institutionSlugs[rule.institutionId] ?? rule.institutionId,
        name: rule.institutionName,
        abbreviation: rule.abbreviation,
        rules: admissionScoreRules.filter((candidate) => candidate.institutionId === rule.institutionId),
      },
    ]),
  ).values(),
);

function scoreBand(mark: number, eightAtNinety = false, zeroBelowThirty = false): number {
  if (mark >= 90 && eightAtNinety) return 8;
  if (mark >= 80) return 7;
  if (mark >= 70) return 6;
  if (mark >= 60) return 5;
  if (mark >= 50) return 4;
  if (mark >= 40) return 3;
  if (mark >= 30) return 2;
  return zeroBelowThirty ? 0 : 1;
}

function nameFor(subject: SubjectMark): string {
  return subject.subjectName ?? getSubjectDefinition(subject.subjectId)?.name ?? subject.subjectId;
}

function validSubjects(subjects: readonly SubjectMark[]) {
  const seen = new Set<string>();
  return subjects
    .filter((subject) => Number.isFinite(subject.mark) && subject.mark >= 0 && subject.mark <= 100)
    .map((subject) => ({ ...subject, subjectId: canonicalSubjectId(subject.subjectId) }))
    .filter((subject) => {
      if (seen.has(subject.subjectId)) return false;
      seen.add(subject.subjectId);
      return true;
    });
}

function mapById(subjects: ReturnType<typeof validSubjects>) {
  return new Map(subjects.map((subject) => [subject.subjectId, subject]));
}

function topAcademic(subjects: ReturnType<typeof validSubjects>, count: number, requiredIds: string[] = []) {
  const eligible = subjects.filter((subject) => subject.subjectId !== "life-orientation");
  const required = requiredIds.map((id) => eligible.find((subject) => subject.subjectId === id)).filter((subject) => subject !== undefined);
  const remaining = eligible.filter((subject) => !required.some((item) => item.subjectId === subject.subjectId)).sort((a, b) => b.mark - a.mark);
  return [...required, ...remaining].slice(0, count);
}

function englishLanguageId(subjects: ReturnType<typeof validSubjects>) {
  return subjects.find((subject) =>
    ["home-language", "first-additional-language"].includes(subject.subjectId) &&
    /\benglish\b/i.test(subject.subjectName ?? ""),
  )?.subjectId ?? "";
}

function mathematicsId(subjects: ReturnType<typeof validSubjects>) {
  for (const id of ["mathematics", "mathematical-literacy", "technical-mathematics"]) {
    if (subjects.some((subject) => subject.subjectId === id)) return id;
  }
  return "";
}

function breakdownForAll(subjects: ReturnType<typeof validSubjects>, selected: ReturnType<typeof validSubjects>, points: (subject: ReturnType<typeof validSubjects>[number]) => number, note: string): ScoreBreakdownItem[] {
  return subjects.map((subject) => ({
    subjectId: subject.subjectId,
    subjectName: nameFor(subject),
    mark: subject.mark,
    points: points(subject),
    included: selected.some((item) => item.subjectId === subject.subjectId),
    note: selected.some((item) => item.subjectId === subject.subjectId) ? note : "Not included in this score.",
  }));
}

export function calculateAdmissionScore(ruleId: string, input: readonly SubjectMark[], programmeRequiredSubjectIds: readonly string[] = []): AdmissionScoreResult {
  const rule = admissionScoreRules.find((item) => item.id === ruleId);
  if (!rule) throw new Error(`Unknown admission score rule: ${ruleId}`);
  const subjects = validSubjects(input);
  const byId = mapById(subjects);
  const warnings = [...rule.notes];
  if (admissionSourceStatus(rule.source) === "review_due") warnings.push(`Source review due: last checked ${rule.source.lastVerifiedAt}. Confirm current requirements with the institution before applying.`);
  const programmeRequiredIds = Array.from(new Set(programmeRequiredSubjectIds.map(canonicalSubjectId))).filter((id) => byId.has(id));

  if (rule.formula === "no_universal_score") {
    return { rule, score: null, maximumScore: null, isComplete: false, breakdown: [], warnings, explanation: rule.summary };
  }

  if (rule.formula === "wits_special_aps") {
    const lo = byId.get("life-orientation");
    const others = topAcademic(subjects, 6, programmeRequiredIds);
    const selected = [...others, ...(lo ? [lo] : [])];
    const englishId = englishLanguageId(subjects);
    const points = (subject: ReturnType<typeof validSubjects>[number]) => {
      if (subject.subjectId === "life-orientation") return subject.mark >= 90 ? 4 : subject.mark >= 80 ? 3 : subject.mark >= 70 ? 2 : subject.mark >= 60 ? 1 : 0;
      const ordinary = subject.mark >= 90 ? 8 : subject.mark >= 80 ? 7 : subject.mark >= 70 ? 6 : subject.mark >= 60 ? 5 : subject.mark >= 50 ? 4 : subject.mark >= 40 ? 3 : 0;
      return [englishId, "mathematics"].includes(subject.subjectId) && subject.mark >= 60 ? ordinary + 2 : ordinary;
    };
    const score = selected.reduce((total, subject) => total + points(subject), 0);
    return { rule, score, maximumScore: rule.maximumScore, isComplete: selected.length === 7 && Boolean(englishId), breakdown: breakdownForAll(subjects, selected, points, "Included in Wits APS."), warnings: englishId ? warnings : [...warnings, "Identify which language result is English before relying on the special English scale."], explanation: rule.summary };
  }

  if (rule.formula === "stellenbosch_engineering") {
    const math = byId.get("mathematics");
    const science = byId.get("physical-sciences");
    const selected = topAcademic(subjects.filter((item) => item.subjectId !== "mathematical-literacy"), 6);
    const average = selected.length ? selected.reduce((total, item) => total + item.mark, 0) / selected.length : 0;
    const complete = Boolean(math && science && selected.length === 6);
    return { rule, score: complete ? Math.round((math?.mark ?? 0) + (science?.mark ?? 0) + 6 * average) : null, maximumScore: 800, isComplete: complete, breakdown: breakdownForAll(subjects, selected, (subject) => subject.mark, "Included in the six-subject matric average."), warnings: complete ? warnings : [...warnings, "Mathematics, Physical Sciences and six eligible results are required."], explanation: `${rule.summary} Current six-subject average: ${average.toFixed(1)}%.` };
  }

  if (rule.formula === "stellenbosch_science") {
    const math = byId.get("mathematics");
    const language = englishLanguageId(subjects);
    const others = subjects.filter((item) => item.subjectId !== "life-orientation" && item.subjectId !== "mathematics").sort((a, b) => b.mark - a.mark);
    const languageSubject = others.find((item) => item.subjectId === language);
    const selectedOthers = [...(languageSubject ? [languageSubject] : []), ...others.filter((item) => item !== languageSubject)].slice(0, 5);
    const complete = Boolean(math && languageSubject && selectedOthers.length === 5);
    const score = complete ? Math.round((((math?.mark ?? 0) * 2 + selectedOthers.reduce((total, item) => total + item.mark, 0)) / 7) * 10) / 10 : null;
    return { rule, score, maximumScore: 100, isComplete: complete, breakdown: breakdownForAll(subjects, [...(math ? [math] : []), ...selectedOthers], (subject) => subject.mark, "Included in the weighted Science selection formula; Mathematics is counted twice in the final total."), warnings: complete ? warnings : [...warnings, "Mathematics, a recognised language and five other eligible results are required."], explanation: rule.summary };
  }

  if (rule.formula === "cput_method_2") {
    const language = byId.get(englishLanguageId(subjects));
    const math = byId.get("mathematics") ?? byId.get("technical-mathematics");
    const science = byId.get("physical-sciences") ?? byId.get("technical-sciences");
    const next = subjects.filter((item) => item.subjectId !== "life-orientation" && item !== language && item !== math && item !== science).sort((a, b) => b.mark - a.mark)[0];
    const complete = Boolean(language && math && science && next);
    const score = complete ? Math.round((((language?.mark ?? 0) + 2 * (math?.mark ?? 0) + 2 * (science?.mark ?? 0) + (next?.mark ?? 0)) / 10) * 10) / 10 : null;
    const selected = [language, math, science, next].filter((item) => item !== undefined);
    return { rule, score, maximumScore: 60, isComplete: complete, breakdown: breakdownForAll(subjects, selected, (subject) => subject.mark / 10, "Included; Mathematics and Physical Sciences are weighted twice in the final formula."), warnings, explanation: rule.summary };
  }

  const languageIds = ["home-language", "first-additional-language"].filter((id) => byId.has(id));
  const requiredIds = rule.id === "nwu-aps-2027"
    ? [...languageIds, mathematicsId(subjects)].filter(Boolean)
    : rule.id === "ukzn-aps-2027"
      ? [englishLanguageId(subjects), mathematicsId(subjects)].filter(Boolean)
      : rule.id === "unisa-aps-current-pending"
        ? [englishLanguageId(subjects)].filter(Boolean)
        : rule.id === "mandela-as-2026"
          ? [...languageIds, mathematicsId(subjects)].filter(Boolean)
          : rule.formula === "raw_percentage_six" || rule.formula === "rhodes_continuous"
            ? [englishLanguageId(subjects)].filter(Boolean)
            : [];
  const allRequiredIds = Array.from(new Set([...requiredIds, ...programmeRequiredIds]));
  const ujEligible = subjects.filter((subject) => subject.subjectId !== "life-orientation");
  const selected = rule.id === "uj-aps-2027" && !programmeRequiredIds.length ? ujEligible.slice(0, 6) : topAcademic(subjects, 6, allRequiredIds);
  const eightAtNinety = ["nwu-aps-2027", "ufs-ap-2027", "ukzn-aps-2027", "cut-ap-2026"].includes(rule.id);
  const zeroBelowThirty = ["ufs-ap-2027", "tut-aps-2027", "cut-ap-2026"].includes(rule.id);

  if (rule.formula === "raw_percentage_six") {
    const points = (subject: ReturnType<typeof validSubjects>[number]) => rule.id === "uct-fps-2027" && subject.mark < 40 ? 0 : subject.mark;
    const score = selected.reduce((total, subject) => total + points(subject), 0);
    const fundamentalsComplete = rule.id === "mandela-as-2026"
      ? languageIds.length === 2 && Boolean(mathematicsId(subjects))
      : rule.id === "uct-fps-2027"
        ? Boolean(englishLanguageId(subjects))
        : true;
    return { rule, score, maximumScore: 600, isComplete: selected.length === 6 && fundamentalsComplete, breakdown: breakdownForAll(subjects, selected, points, rule.id === "uct-fps-2027" ? "Raw percentage included; results below 40 contribute zero." : "Raw percentage included."), warnings: fundamentalsComplete ? warnings : [...warnings, "Add or identify the compulsory language and Mathematics results required by this method."], explanation: rule.summary };
  }
  if (rule.formula === "rhodes_continuous") {
    const points = (subject: ReturnType<typeof validSubjects>[number]) => subject.mark < 40 ? 0 : subject.mark / 10;
    const score = Math.round(selected.reduce((total, subject) => total + points(subject), 0) * 10) / 10;
    const englishId = englishLanguageId(subjects);
    return { rule, score, maximumScore: 60, isComplete: selected.length === 6 && Boolean(englishId), breakdown: breakdownForAll(subjects, selected, points, "Percentage divided by ten."), warnings: englishId ? warnings : [...warnings, "Identify which language result is English before relying on this score."], explanation: rule.summary };
  }

  const bandPoints = (subject: ReturnType<typeof validSubjects>[number]) => scoreBand(subject.mark, eightAtNinety, zeroBelowThirty);
  let score = selected.reduce((total, subject) => total + bandPoints(subject), 0);
  let scoreSelected = selected;
  if (rule.formula === "ufs_ap" || rule.formula === "cut_ap") {
    const lo = byId.get("life-orientation");
    const loPoint = lo && lo.mark >= 60 ? 1 : 0;
    score += loPoint;
    if (lo) scoreSelected = [...selected, lo];
  }
  const fundamentalsComplete = rule.id === "nwu-aps-2027"
    ? languageIds.length === 2 && Boolean(mathematicsId(subjects))
    : rule.id === "ukzn-aps-2027"
      ? Boolean(englishLanguageId(subjects) && mathematicsId(subjects))
      : rule.id === "unisa-aps-current-pending"
        ? Boolean(englishLanguageId(subjects))
        : rule.formula === "ufs_ap" || rule.formula === "cut_ap"
          ? Boolean(byId.get("life-orientation"))
          : true;
  const incompleteFundamentalsWarning = rule.formula === "ufs_ap" || rule.formula === "cut_ap"
    ? "Add a Life Orientation result so the published bonus rule can be assessed."
    : "Add or identify the compulsory language and Mathematics results required by this method.";
  return { rule, score, maximumScore: rule.maximumScore, isComplete: selected.length === 6 && fundamentalsComplete, breakdown: breakdownForAll(subjects, scoreSelected, (subject) => subject.subjectId === "life-orientation" ? (subject.mark >= 60 ? 1 : 0) : bandPoints(subject), subjectIdNote(rule, "Included in score.")), warnings: fundamentalsComplete ? warnings : [...warnings, incompleteFundamentalsWarning], explanation: rule.summary };
}

function subjectIdNote(_rule: AdmissionScoreRule, note: string) { return note; }

export function calculateAllAdmissionScores(subjects: readonly SubjectMark[]) {
  return admissionScoreRules.map((rule) => calculateAdmissionScore(rule.id, subjects));
}

export interface OfficialSubjectRequirement {
  label: string;
  subjectOptions: readonly string[];
  minimumMark: number;
  optionMinimumMarks?: Readonly<Record<string, number>>;
}

export interface OfficialProgrammeRequirement {
  id: string;
  institutionId: string;
  institutionName: string;
  programmeName: string;
  academicYear: number;
  scoreRuleId: string;
  minimumScore: number | null;
  thresholdMeaning: "minimum" | "likely" | "guaranteed" | "provisional";
  subjectRequirements: readonly OfficialSubjectRequirement[];
  source: OfficialSource;
}

export const officialProgrammeRequirements: readonly OfficialProgrammeRequirement[] = [
  { id: "wits-mechanical-2027", institutionId: "wits", institutionName: "University of the Witwatersrand", programmeName: "BSc(Eng) Mechanical Engineering", academicYear: 2027, scoreRuleId: "wits-aps-2027", minimumScore: 42, thresholdMeaning: "minimum", subjectRequirements: [{ label: "English HL or FAL", subjectOptions: ["home-language", "first-additional-language"], minimumMark: 60 }, { label: "Mathematics", subjectOptions: ["mathematics"], minimumMark: 60 }, { label: "Physical Sciences", subjectOptions: ["physical-sciences"], minimumMark: 60 }], source: { title: "Mechanical Engineering course finder", organisation: "University of the Witwatersrand", url: "https://www.wits.ac.za/course-finder/undergraduate/ebe/mechanical-engineering/", pageOrSection: "Entry requirements", academicYear: 2027, lastVerifiedAt: verifiedAt } },
  { id: "up-chemical-2027", institutionId: "up", institutionName: "University of Pretoria", programmeName: "BEng Chemical Engineering (4 year)", academicYear: 2027, scoreRuleId: "up-aps-2027", minimumScore: 35, thresholdMeaning: "minimum", subjectRequirements: [{ label: "English HL or FAL", subjectOptions: ["home-language", "first-additional-language"], minimumMark: 60 }, { label: "Mathematics", subjectOptions: ["mathematics"], minimumMark: 70 }, { label: "Physical Sciences", subjectOptions: ["physical-sciences"], minimumMark: 70 }], source: { title: "BEng Chemical Engineering 4-year programme", organisation: "University of Pretoria", url: "https://www.up.ac.za/programmes/undergraduate/beng-chemical-engineering-4-year-programme/2027", pageOrSection: "2027 admission requirements", academicYear: 2027, lastVerifiedAt: verifiedAt } },
  { id: "uj-civil-2027", institutionId: "uj", institutionName: "University of Johannesburg", programmeName: "BEng Civil Engineering", academicYear: 2027, scoreRuleId: "uj-aps-2027", minimumScore: 32, thresholdMeaning: "minimum", subjectRequirements: [{ label: "English", subjectOptions: ["home-language", "first-additional-language"], minimumMark: 60 }, { label: "Mathematics or Technical Mathematics", subjectOptions: ["mathematics", "technical-mathematics"], minimumMark: 60 }, { label: "Physical Sciences", subjectOptions: ["physical-sciences"], minimumMark: 60 }], source: admissionScoreRules.find((rule) => rule.id === "uj-aps-2027")!.source },
  { id: "uct-chemical-band-a-2027", institutionId: "uct", institutionName: "University of Cape Town", programmeName: "BSc Engineering in Chemical Engineering — Band A", academicYear: 2027, scoreRuleId: "uct-fps-2027", minimumScore: 500, thresholdMeaning: "guaranteed", subjectRequirements: [{ label: "Mathematics", subjectOptions: ["mathematics"], minimumMark: 80 }, { label: "Physical Sciences", subjectOptions: ["physical-sciences"], minimumMark: 75 }], source: { title: "Faculty of Engineering & the Built Environment — NSC Entrance Requirements 2027", organisation: "University of Cape Town", url: "https://ebe.uct.ac.za/sites/default/files/media/documents/ebe_uct_ac_za/53/ebe-2027-nsc-entry-requirements.pdf", pageOrSection: "pp.1–2", academicYear: 2027, lastVerifiedAt: verifiedAt } },
  { id: "stellenbosch-chemical-2027", institutionId: "stellenbosch", institutionName: "Stellenbosch University", programmeName: "BEng Chemical Engineering", academicYear: 2027, scoreRuleId: "stellenbosch-engineering-2027", minimumScore: 640, thresholdMeaning: "provisional", subjectRequirements: [{ label: "Mathematics", subjectOptions: ["mathematics"], minimumMark: 75 }, { label: "Physical Sciences", subjectOptions: ["physical-sciences"], minimumMark: 65 }], source: { title: "About the BEng Chemical Engineering programme", organisation: "Stellenbosch University", url: "https://www.su.ac.za/en/faculties/engineering/departments/chemical-engineering/undergraduate/about-beng-programme", pageOrSection: "2027 provisional selection requirements", academicYear: 2027, lastVerifiedAt: verifiedAt } },
  { id: "nwu-engineering-2027", institutionId: "nwu", institutionName: "North-West University", programmeName: "BEng Engineering programmes", academicYear: 2027, scoreRuleId: "nwu-aps-2027", minimumScore: 34, thresholdMeaning: "minimum", subjectRequirements: [{ label: "English or Afrikaans HL/FAL", subjectOptions: ["home-language", "first-additional-language"], minimumMark: 60 }, { label: "Mathematics", subjectOptions: ["mathematics"], minimumMark: 70 }, { label: "Physical Sciences", subjectOptions: ["physical-sciences"], minimumMark: 70 }], source: { title: "2027 Grade 12 Prospectus", organisation: "North-West University", url: "https://studies.nwu.ac.za/sites/studies.nwu.ac.za/files/files/undergrad/2027-Grade-12-prospectus.pdf", pageOrSection: "Engineering p.27", academicYear: 2027, lastVerifiedAt: verifiedAt } },
  { id: "ufs-data-science-2027", institutionId: "ufs", institutionName: "University of the Free State", programmeName: "BSc Information Technology: Data Science", academicYear: 2027, scoreRuleId: "ufs-ap-2027", minimumScore: 32, thresholdMeaning: "minimum", subjectRequirements: [{ label: "English", subjectOptions: ["home-language", "first-additional-language"], minimumMark: 50 }, { label: "Mathematics", subjectOptions: ["mathematics"], minimumMark: 70 }, { label: "Physical Sciences", subjectOptions: ["physical-sciences"], minimumMark: 60 }], source: { title: "UFS Undergraduate Prospectus 2027", organisation: "University of the Free State", url: "https://www.ufs.ac.za/docs/librariesprovider44/undergraduate/ufs---ug-prospectus-2027---jan.pdf?sfvrsn=f3a0f820_1", pageOrSection: "Programme tables pp.26–27", academicYear: 2027, lastVerifiedAt: verifiedAt } },
  { id: "ukzn-engineering-2027", institutionId: "ukzn", institutionName: "University of KwaZulu-Natal", programmeName: "BSc Engineering programmes", academicYear: 2027, scoreRuleId: "ukzn-aps-2027", minimumScore: 33, thresholdMeaning: "minimum", subjectRequirements: [{ label: "English", subjectOptions: ["home-language", "first-additional-language"], minimumMark: 50 }, { label: "Life Orientation", subjectOptions: ["life-orientation"], minimumMark: 50 }, { label: "Mathematics", subjectOptions: ["mathematics"], minimumMark: 65 }, { label: "Physical Sciences", subjectOptions: ["physical-sciences"], minimumMark: 65 }], source: admissionScoreRules.find((rule) => rule.id === "ukzn-aps-2027")!.source },
  { id: "mandela-bengtech-industrial-2026", institutionId: "nelson-mandela", institutionName: "Nelson Mandela University", programmeName: "BEngTech Industrial Engineering", academicYear: 2026, scoreRuleId: "mandela-as-2026", minimumScore: 370, thresholdMeaning: "minimum", subjectRequirements: [{ label: "Mathematics or Technical Mathematics", subjectOptions: ["mathematics", "technical-mathematics"], minimumMark: 60 }, { label: "Physical Sciences or Technical Sciences", subjectOptions: ["physical-sciences", "technical-sciences"], minimumMark: 50 }], source: admissionScoreRules.find((rule) => rule.id === "mandela-as-2026")!.source },
  { id: "rhodes-bsc-2027", institutionId: "rhodes", institutionName: "Rhodes University", programmeName: "Bachelor of Science", academicYear: 2027, scoreRuleId: "rhodes-aps-2027", minimumScore: 45, thresholdMeaning: "minimum", subjectRequirements: [{ label: "English HL (60%) or FAL (65%)", subjectOptions: ["home-language", "first-additional-language"], minimumMark: 60, optionMinimumMarks: { "home-language": 60, "first-additional-language": 65 } }, { label: "Mathematics", subjectOptions: ["mathematics"], minimumMark: 50 }, { label: "Life or Physical Sciences", subjectOptions: ["life-sciences", "physical-sciences"], minimumMark: 60 }, { label: "Life Orientation", subjectOptions: ["life-orientation"], minimumMark: 50 }], source: admissionScoreRules.find((rule) => rule.id === "rhodes-aps-2027")!.source },
  { id: "tut-civil-2027", institutionId: "tut", institutionName: "Tshwane University of Technology", programmeName: "BEngTech Civil Engineering", academicYear: 2027, scoreRuleId: "tut-aps-2027", minimumScore: 30, thresholdMeaning: "minimum", subjectRequirements: [{ label: "English", subjectOptions: ["home-language", "first-additional-language"], minimumMark: 50 }, { label: "Mathematics or Technical Mathematics", subjectOptions: ["mathematics", "technical-mathematics"], minimumMark: 60 }, { label: "Physical Sciences or Technical Sciences", subjectOptions: ["physical-sciences", "technical-sciences"], minimumMark: 50 }], source: { title: "Faculty of Engineering and the Built Environment Prospectus", organisation: "Tshwane University of Technology", url: "https://www.tut.ac.za/media/tshwane-interim/site-content/images/prospectus/Part4_FEBE_Prospectus.pdf", pageOrSection: "Civil Engineering pp.88–89", academicYear: 2027, lastVerifiedAt: verifiedAt } },
] as const;

export interface OfficialProgrammeAssessment {
  requirement: OfficialProgrammeRequirement;
  scoreResult: AdmissionScoreResult;
  status: "appears_met" | "close" | "gaps" | "unknown";
  requirementsMet: string[];
  requirementsNotMet: string[];
  scoreGap: number | null;
}

export function assessOfficialProgrammes(subjects: readonly SubjectMark[]): OfficialProgrammeAssessment[] {
  const valid = validSubjects(subjects);
  const byId = mapById(valid);
  return officialProgrammeRequirements.map((requirement) => {
    const requirementsMet: string[] = [];
    const requirementsNotMet: string[] = [];
    const programmeRequiredIds: string[] = [];
    let largestSubjectGap = 0;
    let hasMissingRequirement = false;
    let hasKnownSubjectFailure = false;
    for (const subjectRequirement of requirement.subjectRequirements) {
      const requiresNamedEnglishOrAfrikaans = /^English or Afrikaans/i.test(subjectRequirement.label);
      const requiresNamedEnglish = /^English(?:\s|$)/i.test(subjectRequirement.label) && !requiresNamedEnglishOrAfrikaans;
      const matches = subjectRequirement.subjectOptions
        .map((id) => byId.get(id))
        .filter((item) => item !== undefined)
        .filter((item) => !requiresNamedEnglish || /\benglish\b/i.test(item.subjectName ?? ""))
        .filter((item) => !requiresNamedEnglishOrAfrikaans || /\b(?:english|afrikaans)\b/i.test(item.subjectName ?? ""));
      const minimumFor = (subjectId: string) => subjectRequirement.optionMinimumMarks?.[subjectId] ?? subjectRequirement.minimumMark;
      const best = matches.sort((a, b) => (b.mark - minimumFor(b.subjectId)) - (a.mark - minimumFor(a.subjectId)))[0];
      if (best) programmeRequiredIds.push(best.subjectId);
      const minimumMark = best ? minimumFor(best.subjectId) : subjectRequirement.minimumMark;
      if (best && best.mark >= minimumMark) requirementsMet.push(`${subjectRequirement.label}: ${best.mark}% meets ${minimumMark}%.`);
      else {
        const current = best?.mark ?? null;
        const gap = current === null ? null : minimumMark - current;
        if (gap === null) hasMissingRequirement = true;
        else {
          hasKnownSubjectFailure = true;
          largestSubjectGap = Math.max(largestSubjectGap, gap);
        }
        requirementsNotMet.push(current === null ? `${subjectRequirement.label}: subject result missing or not identified.` : `${subjectRequirement.label}: ${current}% is ${gap} percentage point${gap === 1 ? "" : "s"} below ${minimumMark}%.`);
      }
    }
    const scoreResult = calculateAdmissionScore(requirement.scoreRuleId, subjects, programmeRequiredIds);
    const scoreGap = requirement.minimumScore === null || scoreResult.score === null ? null : Math.max(0, Math.round((requirement.minimumScore - scoreResult.score) * 10) / 10);
    const scoreGapRatio = scoreGap === null || requirement.minimumScore === null || requirement.minimumScore === 0 ? null : scoreGap / requirement.minimumScore;
    const allMet = scoreResult.isComplete && (scoreGap === 0 || scoreGap === null) && requirementsNotMet.length === 0;
    const close = !allMet && scoreResult.isComplete && !hasMissingRequirement && (scoreGapRatio === null || scoreGapRatio <= 0.06) && largestSubjectGap <= 5;
    const status: OfficialProgrammeAssessment["status"] = allMet
      ? "appears_met"
      : close
        ? "close"
        : hasKnownSubjectFailure || (scoreResult.isComplete && scoreGap !== null && scoreGap > 0)
          ? "gaps"
          : "unknown";
    return { requirement, scoreResult, status, requirementsMet, requirementsNotMet, scoreGap };
  }).sort((a, b) => {
    const order = { appears_met: 4, close: 3, gaps: 2, unknown: 1 };
    const aGapRatio = a.scoreGap === null || !a.requirement.minimumScore ? Number.POSITIVE_INFINITY : a.scoreGap / a.requirement.minimumScore;
    const bGapRatio = b.scoreGap === null || !b.requirement.minimumScore ? Number.POSITIVE_INFINITY : b.scoreGap / b.requirement.minimumScore;
    return order[b.status] - order[a.status]
      || a.requirementsNotMet.length - b.requirementsNotMet.length
      || aGapRatio - bGapRatio
      || a.requirement.institutionName.localeCompare(b.requirement.institutionName);
  });
}
