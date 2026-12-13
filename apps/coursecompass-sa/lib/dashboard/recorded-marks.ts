import { getSubjectDefinition, type SubjectMark } from "@/lib/coursecompass";

export function summarizeRecordedMarks(input: readonly SubjectMark[] | undefined) {
  const subjects = Array.isArray(input) ? input.filter((subject) =>
    subject && typeof subject.subjectId === "string" && Number.isFinite(subject.mark)
    && subject.mark >= 0 && subject.mark <= 100,
  ).map(({ subjectId, subjectName, mark }) => ({
    subjectId, name: subjectName || getSubjectDefinition(subjectId)?.name || subjectId, mark,
  })) : [];
  const average = subjects.length
    ? Math.round(subjects.reduce((total, { mark }) => total + mark, 0) / subjects.length)
    : null;
  return { subjects, average };
}
