import assert from "node:assert/strict";
import test from "node:test";

import {
  ADMISSION_GUIDANCE_NOTICE,
  DEMONSTRATION_DATA_NOTICE,
  analyseEligibilityGaps,
  apsMethods,
  calculateAps,
  careers,
  convertMarkToApsPoints,
  findProgramme,
  fundingOpportunities,
  getDeadlineState,
  institutions,
  isApsCalculationInput,
  isCareerMatchInput,
  isProgrammeMatchInput,
  matchCareers,
  matchProgrammes,
  normaliseSubjectId,
  programmes,
  scoreInterestAnswers,
  searchCareers,
  searchFunding,
  searchProgrammes,
  validateSubjectMarks,
} from "../lib/coursecompass.ts";

const strongProfile = [
  { subjectId: "Home Language", mark: 75 },
  { subjectId: "First Additional Language", mark: 70 },
  { subjectId: "Maths", mark: 75 },
  { subjectId: "Physics", mark: 70 },
  { subjectId: "Life Sciences", mark: 65 },
  { subjectId: "Geography", mark: 60 },
  { subjectId: "Information Technology", mark: 65 },
  { subjectId: "LO", mark: 90 },
];

test("normalises common NSC subject names and validates marks", () => {
  assert.equal(normaliseSubjectId("Maths"), "mathematics");
  assert.equal(normaliseSubjectId("physics"), "physical-sciences");
  assert.equal(normaliseSubjectId("custom robotics"), null);

  assert.deepEqual(validateSubjectMarks(strongProfile), []);
  const issues = validateSubjectMarks([
    { subjectId: "Mathematics", mark: 60 },
    { subjectId: "Maths", mark: 101 },
  ]);
  assert.ok(issues.some((issue) => issue.code === "duplicate"));
  assert.ok(issues.some((issue) => issue.code === "out_of_range"));
});

test("converts percentage bands at their boundaries", () => {
  assert.equal(convertMarkToApsPoints(80), 7);
  assert.equal(convertMarkToApsPoints(79.9), 6);
  assert.equal(convertMarkToApsPoints(70), 6);
  assert.equal(convertMarkToApsPoints(30), 2);
  assert.equal(convertMarkToApsPoints(0), 1);
  assert.throws(() => convertMarkToApsPoints(101), RangeError);
});

test("calculates a transparent APS and makes Life Orientation configurable", () => {
  const excluded = calculateAps({ subjects: strongProfile, methodId: "general-demo" });
  const included = calculateAps({
    subjects: strongProfile,
    methodId: "general-demo",
    includeLifeOrientation: true,
  });

  assert.equal(excluded.isComplete, true);
  assert.equal(excluded.includeLifeOrientation, false);
  assert.ok(
    excluded.excludedSubjects.some(
      (subject) => subject.subjectId === "life-orientation" && subject.reason === "life_orientation_excluded",
    ),
  );
  assert.ok(included.score > excluded.score);
  assert.match(excluded.dataLabel, /demonstration/i);
  assert.ok(excluded.warnings.includes(DEMONSTRATION_DATA_NOTICE));
  assert.equal(excluded.disclaimer, ADMISSION_GUIDANCE_NOTICE);
});

test("keeps every seeded admissions method and programme pending annual verification", () => {
  assert.deepEqual(
    apsMethods.map((method) => method.id),
    ["general-demo", "wits-demo", "up-demo", "uj-demo"],
  );
  assert.ok(apsMethods.every((method) => method.source.verificationStatus === "pending_verification"));
  assert.ok(programmes.every((programme) => programme.source.dataStatus === "demonstration"));
  assert.ok(programmes.every((programme) => programme.source.annualVerificationRequired));
  assert.ok(programmes.every((programme) => /demonstration/i.test(programme.dataLabel)));
});

test("matches programmes without allowing ineligible routes to outrank eligible routes", () => {
  const matches = matchProgrammes({
    subjects: strongProfile,
    interests: {
      mathematical_problem_solving: 95,
      laboratory: 90,
      computing: 85,
      mining_and_earth: 80,
    },
  });

  assert.ok(matches.some((match) => match.eligibilityStatus === "eligible"));
  const firstNotEligible = matches.findIndex(
    (match) => match.eligibilityStatus === "not_eligible",
  );
  const lastEligible = matches.findLastIndex(
    (match) => match.eligibilityStatus === "eligible",
  );
  assert.ok(firstNotEligible === -1 || lastEligible < firstNotEligible);
  assert.ok(matches.every((match) => match.warnings.some((warning) => /pending annual verification/i.test(warning))));
  assert.ok(matches.every((match) => match.explanations.length > 0));
});

test("explains subject gaps and offers practical alternatives", () => {
  const weakProfile = [
    { subjectId: "home-language", mark: 55 },
    { subjectId: "first-additional-language", mark: 52 },
    { subjectId: "mathematics", mark: 56 },
    { subjectId: "physical-sciences", mark: 58 },
    { subjectId: "life-sciences", mark: 50 },
    { subjectId: "geography", mark: 50 },
  ];
  const science = findProgramme("up-bsc-physical-sciences-demo");
  assert.ok(science);
  const analysis = analyseEligibilityGaps(science, weakProfile);
  assert.ok(analysis.gaps.some((gap) => gap.kind === "subject_shortfall"));
  assert.ok(analysis.gaps.every((gap) => gap.explanation.length > 0 && gap.action.length > 0));

  const artisan = matchProgrammes({ subjects: weakProfile }).find(
    (match) => match.programmeId === "occupational-millwright-pathway-demo",
  );
  assert.equal(artisan?.eligibilityStatus, "alternative");
  assert.ok(
    artisan?.alternativePathways.some(
      (pathway) => pathway.type === "provider_confirmation",
    ),
  );
});

test("scores concise interest answers and ranks matching careers", () => {
  const profile = scoreInterestAnswers([
    { questionId: "mining", score: 5 },
    { questionId: "field-work", score: 5 },
    { questionId: "machines", score: 5 },
    { questionId: "computing", score: 1 },
  ]);
  assert.equal(profile.mining_and_earth, 100);
  assert.equal(profile.computing, 0);

  const matches = matchCareers({
    subjects: strongProfile,
    interests: profile,
    preferences: { studyRoutes: ["university", "university_of_technology"] },
  });
  const mining = matches.find((match) => match.careerId === "mining-engineer");
  const software = matches.find((match) => match.careerId === "software-developer");
  assert.ok(mining && software);
  assert.ok(mining.overallMatchScore > software.overallMatchScore);
  assert.ok(mining.reasons.length > 0);
});

test("searches programmes, careers, funding, and evaluates deadlines deterministically", () => {
  assert.ok(searchProgrammes("mining", { route: "university_of_technology" }).length > 0);
  assert.ok(searchProgrammes("", { province: "Northern Cape", route: "tvet" }).length > 0);
  assert.ok(searchCareers("water", {}).some((career) => career.slug.includes("water")));
  assert.ok(searchFunding("", { field: "mining" }).length > 0);

  assert.equal(
    getDeadlineState(
      { openingDate: "2027-04-01", closingDate: "2027-09-30" },
      "2027-03-31",
    ),
    "upcoming",
  );
  assert.equal(
    getDeadlineState(
      { openingDate: "2027-04-01", closingDate: "2027-09-30" },
      "2027-08-01",
    ),
    "open",
  );
  assert.equal(
    getDeadlineState(
      { openingDate: "2027-04-01", closingDate: "2027-09-30" },
      "2027-10-01",
    ),
    "closed",
  );
});

test("provides strict public input guards", () => {
  assert.equal(isApsCalculationInput({ subjects: strongProfile }), true);
  assert.equal(isProgrammeMatchInput({ subjects: strongProfile, interests: { laboratory: 80 } }), true);
  assert.equal(isCareerMatchInput({ subjects: strongProfile, preferences: { willingToRelocate: true } }), true);
  assert.equal(isApsCalculationInput({ subjects: [{ subjectId: "maths", mark: -1 }] }), false);
  assert.equal(isProgrammeMatchInput({ subjects: "not-an-array" }), false);
});

test("includes broad institution, career, and funding catalogues", () => {
  assert.ok(institutions.some((institution) => institution.provinces.includes("Northern Cape")));
  assert.ok(careers.some((career) => career.category === "artisan_and_trades"));
  assert.ok(careers.some((career) => career.category === "mining_and_processing"));
  assert.ok(fundingOpportunities.every((opportunity) => opportunity.listingStatus === "pending_verification"));
});
