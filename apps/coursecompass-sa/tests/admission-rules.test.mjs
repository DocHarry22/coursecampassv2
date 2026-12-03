import assert from "node:assert/strict";
import test from "node:test";

import {
  admissionScoreRules,
  admissionSourceStatus,
  assessOfficialProgrammes,
  calculateAdmissionScore,
  officialProgrammeRequirements,
} from "../lib/admission-rules.ts";

function subjects(entries) {
  return entries.map(([subjectId, mark, subjectName]) => ({
    subjectId,
    mark,
    ...(subjectName ? { subjectName } : {}),
  }));
}

test("keeps every admission rule traceable to a dated official source", () => {
  assert.ok(admissionScoreRules.length >= 15);
  assert.equal(new Set(admissionScoreRules.map((rule) => rule.id)).size, admissionScoreRules.length);
  assert.ok(admissionScoreRules.every((rule) => /^https:\/\//.test(rule.source.url)));
  assert.ok(admissionScoreRules.every((rule) => /^\d{4}-\d{2}-\d{2}$/.test(rule.source.lastVerifiedAt)));
  assert.ok(admissionScoreRules.every((rule) => rule.source.organisation.length > 2));
  assert.deepEqual(
    admissionScoreRules
      .filter((rule) => rule.confidence === "pending_verification")
      .map((rule) => rule.institutionId)
      .sort(),
    ["cput", "unisa"],
  );
  assert.ok(officialProgrammeRequirements.every((programme) => /^https:\/\//.test(programme.source.url)));
});

test("calculates the published Wits special English, Mathematics and LO bands", () => {
  const result = calculateAdmissionScore(
    "wits-aps-2027",
    subjects([
      ["home-language", 80, "English Home Language"],
      ["first-additional-language", 50, "isiZulu First Additional Language"],
      ["mathematics", 70],
      ["physical-sciences", 60],
      ["geography", 40],
      ["life-sciences", 30],
      ["information-technology", 20],
      ["life-orientation", 90],
    ]),
  );

  assert.equal(result.score, 33);
  assert.equal(result.isComplete, true);
  assert.equal(result.breakdown.find((item) => item.subjectId === "home-language")?.points, 9);
  assert.equal(result.breakdown.find((item) => item.subjectId === "mathematics")?.points, 8);
  assert.equal(result.breakdown.find((item) => item.subjectId === "life-orientation")?.points, 4);
  assert.equal(result.breakdown.find((item) => item.subjectId === "information-technology")?.included, false);
});

test("applies the Wits English scale to FAL when English is explicitly identified", () => {
  const result = calculateAdmissionScore(
    "wits-aps-2027",
    subjects([
      ["home-language", 80, "isiXhosa Home Language"],
      ["first-additional-language", 70, "English First Additional Language"],
      ["mathematics", 70],
      ["physical-sciences", 60],
      ["geography", 55],
      ["life-sciences", 50],
      ["life-orientation", 80],
    ]),
  );
  assert.equal(result.isComplete, true);
  assert.equal(result.breakdown.find((item) => item.subjectId === "home-language")?.points, 7);
  assert.equal(result.breakdown.find((item) => item.subjectId === "first-additional-language")?.points, 8);
});

test("does not claim a language-specific formula is complete when English is unidentified", () => {
  const profile = subjects([
    ["home-language", 80],
    ["first-additional-language", 70],
    ["mathematics", 70],
    ["physical-sciences", 60],
    ["geography", 55],
    ["life-sciences", 50],
    ["life-orientation", 80],
  ]);
  assert.equal(calculateAdmissionScore("wits-aps-2027", profile).isComplete, false);
  assert.equal(calculateAdmissionScore("uct-fps-2027", profile).isComplete, false);
  assert.equal(calculateAdmissionScore("ukzn-aps-2027", profile).isComplete, false);
});

test("uses the ordinary NSC 1-7 bands for UP and excludes Life Orientation", () => {
  const result = calculateAdmissionScore(
    "up-aps-2027",
    subjects([
      ["home-language", 80],
      ["first-additional-language", 70],
      ["mathematics", 60],
      ["physical-sciences", 50],
      ["geography", 40],
      ["life-sciences", 30],
      ["life-orientation", 100],
    ]),
  );

  assert.equal(result.score, 27);
  assert.equal(result.maximumScore, 42);
  assert.equal(result.breakdown.find((item) => item.subjectId === "life-orientation")?.included, false);
});

test("sets sub-40 UCT FPS contributions to zero", () => {
  const result = calculateAdmissionScore(
    "uct-fps-2027",
    subjects([
      ["home-language", 80, "English Home Language"],
      ["mathematics", 70],
      ["physical-sciences", 60],
      ["geography", 50],
      ["life-sciences", 40],
      ["information-technology", 35],
    ]),
  );

  assert.equal(result.score, 300);
  assert.equal(result.breakdown.find((item) => item.subjectId === "information-technology")?.points, 0);
});

test("calculates both published Stellenbosch faculty selection formulas", () => {
  const profile = subjects([
    ["home-language", 70, "English Home Language"],
    ["first-additional-language", 65],
    ["mathematics", 80],
    ["physical-sciences", 75],
    ["geography", 60],
    ["life-sciences", 55],
    ["life-orientation", 100],
  ]);

  const engineering = calculateAdmissionScore("stellenbosch-engineering-2027", profile);
  const science = calculateAdmissionScore("stellenbosch-science-2027", profile);

  assert.equal(engineering.score, 560);
  assert.equal(engineering.isComplete, true);
  assert.equal(science.score, 69.3);
  assert.equal(science.isComplete, true);
  assert.match(
    science.breakdown.find((item) => item.subjectId === "mathematics")?.note ?? "",
    /Mathematics.*twice/i,
  );
});

test("keeps both languages and Mathematics in the NWU six-subject score", () => {
  const result = calculateAdmissionScore(
    "nwu-aps-2027",
    subjects([
      ["home-language", 40],
      ["first-additional-language", 50],
      ["mathematics", 60],
      ["physical-sciences", 90],
      ["geography", 85],
      ["life-sciences", 80],
      ["information-technology", 75],
    ]),
  );

  assert.equal(result.score, 34);
  assert.equal(result.breakdown.find((item) => item.subjectId === "home-language")?.included, true);
  assert.equal(result.breakdown.find((item) => item.subjectId === "first-additional-language")?.included, true);
  assert.equal(result.breakdown.find((item) => item.subjectId === "information-technology")?.included, false);
});

test("uses zero below 30 and the one-point LO bonus in the UFS AP", () => {
  const result = calculateAdmissionScore(
    "ufs-ap-2027",
    subjects([
      ["home-language", 90],
      ["first-additional-language", 80],
      ["mathematics", 70],
      ["physical-sciences", 60],
      ["geography", 30],
      ["life-sciences", 29],
      ["life-orientation", 60],
    ]),
  );

  assert.equal(result.score, 29);
  assert.equal(result.breakdown.find((item) => item.subjectId === "life-sciences")?.points, 0);
  assert.equal(result.breakdown.find((item) => item.subjectId === "life-orientation")?.points, 1);
});

test("uses English, Mathematics and the best four remaining subjects for UKZN", () => {
  const result = calculateAdmissionScore(
    "ukzn-aps-2027",
    subjects([
      ["home-language", 50, "English Home Language"],
      ["first-additional-language", 30, "Afrikaans First Additional Language"],
      ["mathematics", 60],
      ["physical-sciences", 90],
      ["geography", 80],
      ["life-sciences", 70],
      ["information-technology", 65],
    ]),
  );

  assert.equal(result.score, 35);
  assert.equal(result.breakdown.find((item) => item.subjectId === "first-additional-language")?.included, false);
});

test("keeps both languages and Mathematics in Mandela University's Applicant Score", () => {
  const result = calculateAdmissionScore(
    "mandela-as-2026",
    subjects([
      ["home-language", 70],
      ["first-additional-language", 30],
      ["mathematics", 80],
      ["physical-sciences", 90],
      ["geography", 85],
      ["life-sciences", 75],
      ["information-technology", 65],
    ]),
  );

  assert.equal(result.score, 430);
  assert.equal(result.breakdown.find((item) => item.subjectId === "first-additional-language")?.included, true);
  assert.equal(result.breakdown.find((item) => item.subjectId === "information-technology")?.included, false);
});

test("applies the Rhodes continuous score and the CUT Life Orientation cap", () => {
  const profile = subjects([
    ["home-language", 90],
    ["first-additional-language", 80],
    ["mathematics", 70],
    ["physical-sciences", 60],
    ["geography", 30],
    ["life-sciences", 29],
    ["life-orientation", 60],
  ]);

  const rhodes = calculateAdmissionScore("rhodes-aps-2027", profile);
  const cut = calculateAdmissionScore("cut-ap-2026", profile);

  assert.equal(rhodes.score, 30);
  assert.equal(cut.score, 29);
  assert.equal(cut.breakdown.find((item) => item.subjectId === "life-orientation")?.points, 1);
});

test("does not invent a national TVET APS", () => {
  const result = calculateAdmissionScore(
    "tvet-college-specific-policy-2019",
    subjects([["mathematics", 100]]),
  );

  assert.equal(result.score, null);
  assert.equal(result.maximumScore, null);
  assert.equal(result.isComplete, false);
  assert.match(result.explanation, /no national TVET APS/i);
});

test("programme assessments expose subject gaps and a source-linked threshold", () => {
  const profile = subjects([
    ["home-language", 80, "English Home Language"],
    ["first-additional-language", 75],
    ["mathematics", 80],
    ["physical-sciences", 75],
    ["life-sciences", 70],
    ["geography", 65],
    ["information-technology", 70],
    ["life-orientation", 80],
  ]);
  const wits = assessOfficialProgrammes(profile).find(
    (assessment) => assessment.requirement.id === "wits-mechanical-2027",
  );
  assert.ok(wits);
  assert.equal(wits.status, "appears_met");
  assert.equal(wits.scoreGap, 0);
  assert.match(wits.requirement.source.url, /^https:\/\//);

  const withoutScience = assessOfficialProgrammes(
    profile.filter((subject) => subject.subjectId !== "physical-sciences"),
  ).find((assessment) => assessment.requirement.id === "wits-mechanical-2027");
  assert.ok(withoutScience);
  assert.notEqual(withoutScience.status, "appears_met");
  assert.ok(withoutScience.requirementsNotMet.some((message) => /Physical Sciences.*missing/i.test(message)));
});

test("forces low programme-required subjects into the institution score", () => {
  const profile = subjects([
    ["home-language", 90, "English Home Language"],
    ["first-additional-language", 85, "isiZulu First Additional Language"],
    ["mathematics", 80],
    ["physical-sciences", 40],
    ["geography", 90],
    ["life-sciences", 88],
    ["information-technology", 87],
    ["economics", 86],
    ["life-orientation", 90],
  ]);
  const genericScore = calculateAdmissionScore("wits-aps-2027", profile).score;
  const assessment = assessOfficialProgrammes(profile).find((item) => item.requirement.id === "wits-mechanical-2027");
  assert.ok(assessment);
  assert.ok(assessment.scoreResult.score < genericScore);
  assert.equal(assessment.scoreResult.breakdown.find((item) => item.subjectId === "physical-sciences")?.included, true);
  assert.equal(assessment.status, "gaps");
});

test("uses unknown for missing language identity and never calls mixed subject gaps close", () => {
  const unidentified = subjects([
    ["home-language", 90], ["first-additional-language", 85], ["mathematics", 80],
    ["physical-sciences", 80], ["geography", 80], ["life-sciences", 80], ["life-orientation", 80],
  ]);
  const unknown = assessOfficialProgrammes(unidentified).find((item) => item.requirement.id === "wits-mechanical-2027");
  assert.equal(unknown?.status, "unknown");

  const mixedGaps = assessOfficialProgrammes(subjects([
    ["home-language", 90, "English Home Language"], ["first-additional-language", 85], ["mathematics", 56],
    ["physical-sciences", 40], ["geography", 90], ["life-sciences", 90], ["information-technology", 90], ["life-orientation", 90],
  ])).find((item) => item.requirement.id === "wits-mechanical-2027");
  assert.equal(mixedGaps?.status, "gaps");
});

test("uses the Rhodes English FAL threshold and does not rank across incompatible raw scales", () => {
  const rhodes = assessOfficialProgrammes(subjects([
    ["home-language", 75, "isiXhosa Home Language"], ["first-additional-language", 64, "English First Additional Language"],
    ["mathematics", 70], ["physical-sciences", 70], ["geography", 70], ["life-sciences", 70], ["life-orientation", 70],
  ])).find((item) => item.requirement.id === "rhodes-bsc-2027");
  assert.ok(rhodes?.requirementsNotMet.some((message) => /1 percentage point below 65/.test(message)));

  const highProfile = subjects([
    ["home-language", 90, "English Home Language"], ["first-additional-language", 90, "Afrikaans First Additional Language"],
    ["mathematics", 90], ["physical-sciences", 90], ["geography", 90], ["life-sciences", 90], ["information-technology", 90], ["life-orientation", 90],
  ]);
  const firstMet = assessOfficialProgrammes(highProfile).find((item) => item.status === "appears_met");
  assert.equal(firstMet?.requirement.institutionName, "Nelson Mandela University");
});


test("dated source checks expire without silently changing their historical verification date", () => {
  const source = { ...admissionScoreRules[0].source, lastVerifiedAt: "2026-07-12" };
  assert.equal(admissionSourceStatus(source, new Date("2026-07-13T00:00:00Z")), "checked");
  assert.equal(admissionSourceStatus(source, new Date("2026-12-03T00:00:00Z")), "review_due");
  assert.equal(admissionSourceStatus({ ...source, lastVerifiedAt: "invalid" }), "review_due");
  assert.equal(source.lastVerifiedAt, "2026-07-12");
});
