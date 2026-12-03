export interface AcademicProfileSubjectRow {
  subjectId: string;
  mark: string;
}

export const MIN_PROFILE_SUBJECTS = 7;
export const MAX_PROFILE_SUBJECTS = 14;

export const defaultProfileSubjectIds = [
  "home-language",
  "first-additional-language",
  "mathematics",
  "life-orientation",
  "physical-sciences",
  "geography",
  "information-technology",
] as const;

export function createDefaultProfileSubjectRows(): AcademicProfileSubjectRow[] {
  return defaultProfileSubjectIds.map((subjectId) => ({ subjectId, mark: "" }));
}

export function addProfileSubjectRow(
  rows: readonly AcademicProfileSubjectRow[],
  subjectId: string,
): AcademicProfileSubjectRow[] {
  const normalizedId = subjectId.trim();
  if (!normalizedId || rows.length >= MAX_PROFILE_SUBJECTS || rows.some((row) => row.subjectId === normalizedId)) {
    return [...rows];
  }
  return [...rows, { subjectId: normalizedId, mark: "" }];
}

export function removeLastExtraProfileSubject(
  rows: readonly AcademicProfileSubjectRow[],
): AcademicProfileSubjectRow[] {
  return rows.length > MIN_PROFILE_SUBJECTS ? rows.slice(0, -1) : [...rows];
}
