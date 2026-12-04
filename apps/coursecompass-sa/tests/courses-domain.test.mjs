import "./catalogue-fetch-mock.mjs";
import assert from "node:assert/strict";
import test from "node:test";

import { COURSE_DATA_NOTICE, mockCourses } from "../lib/courses/course-data.ts";
import { buildCoursesUrl, defaultCourseSearchParams, filterAndSortCourses, getCourseSuggestions, getCourseStatistics, getCourses, parseCourseSearchParams, sanitizeCourseSearch } from "../lib/courses/course-service.ts";

test("sanitises course searches and restores all supported URL parameters", () => {
  const url = buildCoursesUrl({ ...defaultCourseSearchParams, query: " computer\n science < ", field: "information-technology", aps: "34", studyMode: "full-time", sort: "lowest-aps", page: 2, pageSize: 24, view: "list" });
  assert.equal(sanitizeCourseSearch(" computer\n science < "), "computer science");
  const restored = parseCourseSearchParams(new URLSearchParams(url.split("?")[1]));
  assert.deepEqual(restored, { ...defaultCourseSearchParams, query: "computer science", field: "information-technology", aps: "34", studyMode: "full-time", sort: "lowest-aps", page: 2, pageSize: 24, view: "list" });
});

test("rejects malformed sorts, page sizes and APS values", () => {
  const restored = parseCourseSearchParams(new URLSearchParams("sort=unsafe&page=-4&pageSize=1000&aps=99"));
  assert.equal(restored.sort, "best-match");
  assert.equal(restored.page, 1);
  assert.equal(restored.pageSize, 12);
  assert.equal(restored.aps, "");
});

test("applies field, qualification, APS, mode and duration filters", () => {
  const results = filterAndSortCourses({ ...defaultCourseSearchParams, field: "information-technology", qualification: "bachelors-degree", aps: "34", studyMode: "full-time", duration: "3" });
  assert.ok(results.length >= 2);
  assert.ok(results.every((course) => course.studyField === "information-technology" && course.qualificationType === "bachelors-degree" && course.apsRequired <= 34 && course.studyMode === "Full-time" && course.durationYears === 3));
});

test("sorts course results by APS and alphabetical labels", () => {
  const byAps = filterAndSortCourses({ ...defaultCourseSearchParams, sort: "lowest-aps" });
  const byCourse = filterAndSortCourses({ ...defaultCourseSearchParams, sort: "course-name" });
  const byInstitution = filterAndSortCourses({ ...defaultCourseSearchParams, sort: "institution-name" });
  assert.ok(byAps[0].apsRequired <= byAps.at(-1).apsRequired);
  assert.ok(byCourse[0].title.localeCompare(byCourse.at(-1).title) <= 0);
  assert.ok(byInstitution[0].institutionName.localeCompare(byInstitution.at(-1).institutionName) <= 0);
});

test("returns grouped keyboard suggestion data", async () => {
  const courseSuggestions = await getCourseSuggestions("bachelor");
  const institutionSuggestions = await getCourseSuggestions("university");
  const qualificationSuggestions = await getCourseSuggestions("diploma");
  assert.ok(courseSuggestions.some((item) => item.group === "Courses"));
  assert.ok(institutionSuggestions.some((item) => item.group === "Institutions"));
  assert.equal(qualificationSuggestions.length, 0);
});

test("catalogue client uses published records and clamps pages without inventing rows", async () => {
  const first = await getCourses(defaultCourseSearchParams);
  const beyond = await getCourses({ ...defaultCourseSearchParams, page: 104 });
  assert.equal(first.total, 26);
  assert.equal(first.courses.length, 12);
  assert.equal(first.totalPages, 3);
  assert.equal(first.isMockData, false);
  assert.equal(beyond.page, 3);
  assert.equal(beyond.courses.length,2);
  assert.ok(beyond.courses.every(row=>!first.courses.some(firstRow=>row.id===firstRow.id)));
  assert.equal(new Set(first.courses.map(row=>row.id)).size, 12);
});

test("marks every seeded course as unverified mock planning data", () => {
  assert.match(COURSE_DATA_NOTICE, /mock planning data/i);
  assert.ok(mockCourses.length >= 18);
  assert.ok(mockCourses.every((course) => course.accreditation === "Verification pending" && course.annualFees === null));
});


test("empty accounts have zero saved choices and out-of-range pages remain usable", async () => {
  assert.equal((await getCourseStatistics(0)).savedCourses, 0);
  assert.equal((await getCourseStatistics()).openApplications, 0);
  const last = await getCourses({ ...defaultCourseSearchParams, page: 104 });
  assert.equal(last.page, 3);
  assert.equal(last.courses.length, 2);
  assert.ok(mockCourses.every((course) => !course.applicationsOpen && course.applicationDeadline === null && course.matchPercentage === 0));
});
