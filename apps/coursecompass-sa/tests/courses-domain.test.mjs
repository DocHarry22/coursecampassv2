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
  assert.ok(qualificationSuggestions.some((item) => item.group === "Qualifications"));
});

test("paginates distinct catalogue records without inventing courses", async () => {
  const first = await getCourses(defaultCourseSearchParams);
  const second = await getCourses({ ...defaultCourseSearchParams, page: 2 });
  assert.equal(first.total, mockCourses.length);
  assert.equal(first.courses.length, 12);
  assert.equal(first.totalPages, 2);
  assert.equal(second.courses.length, 6);
  assert.equal(new Set([...first.courses, ...second.courses].map((course) => course.id)).size, mockCourses.length);
  assert.ok(second.courses.every((course) => mockCourses.some((record) => record.id === course.id)));
  assert.equal(second.page, 2);
  assert.notEqual(first.courses[0].id, second.courses[0].id);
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
  assert.equal(last.page, 2);
  assert.equal(last.courses.length, 6);
  assert.ok(mockCourses.every((course) => !course.applicationsOpen && course.applicationDeadline === null && course.matchPercentage === 0));
});
