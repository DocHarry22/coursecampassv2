import assert from "node:assert/strict";
import test from "node:test";

import {
  addProfileSubjectRow,
  createDefaultProfileSubjectRows,
  MAX_PROFILE_SUBJECTS,
  MIN_PROFILE_SUBJECTS,
  removeLastExtraProfileSubject,
} from "../lib/academic-profile-subjects.ts";

test("starts saved profiles with the seven standard subject rows", () => {
  const rows = createDefaultProfileSubjectRows();
  assert.equal(rows.length, MIN_PROFILE_SUBJECTS);
  assert.equal(new Set(rows.map((row) => row.subjectId)).size, rows.length);
});

test("adds distinct extra matric subjects up to the profile limit", () => {
  const original = createDefaultProfileSubjectRows();
  const withLifeSciences = addProfileSubjectRow(original, "life-sciences");
  assert.equal(original.length, MIN_PROFILE_SUBJECTS);
  assert.equal(withLifeSciences.length, MIN_PROFILE_SUBJECTS + 1);
  assert.equal(withLifeSciences.at(-1)?.subjectId, "life-sciences");
  assert.equal(addProfileSubjectRow(withLifeSciences, "life-sciences").length, withLifeSciences.length);

  let rows = withLifeSciences;
  while (rows.length < MAX_PROFILE_SUBJECTS) rows = addProfileSubjectRow(rows, `extra-${rows.length}`);
  assert.equal(addProfileSubjectRow(rows, "one-too-many").length, MAX_PROFILE_SUBJECTS);
});

test("removes only rows beyond the standard seven", () => {
  const standard = createDefaultProfileSubjectRows();
  const extended = addProfileSubjectRow(standard, "life-sciences");
  assert.equal(removeLastExtraProfileSubject(extended).length, MIN_PROFILE_SUBJECTS);
  assert.equal(removeLastExtraProfileSubject(standard).length, MIN_PROFILE_SUBJECTS);
});
