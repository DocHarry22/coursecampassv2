import type { Resource } from "./catalogue";
import sizes from "./workbook-sizes.json";

export const workbookId = "dbe-rainbow-workbooks-2026-t1-2";
export const workbookPath = "/resources/" + workbookId;
export const languages = Object.keys(sizes["1"].Numeracy);
export const grades = ["1", "2", "3"] as const;

export function workbookSelection(grade?: string, language?: string) {
  const selected = grades.find(g => g === grade) ?? "1";
  const medium = languages.find(l => l.toLowerCase() === language?.toLowerCase()) ?? "English";
  const rows = Object.entries(sizes[selected]).flatMap(([subject, entries]) =>
    Object.entries(entries).filter(([name]) => name === medium || (medium === "English" && name === "English FAL"))
      .map(([name, mb]) => ({ subject, name, mb, heading: "Grade " + selected + ": " + subject })));
  return { grade: selected, language: medium, rows };
}

export function workbookHref(level?: string, language?: string) {
  const selection = workbookSelection(level?.replace(/^Grade /i, ""), language);
  return workbookPath + "?grade=" + selection.grade + "&language=" + encodeURIComponent(selection.language) + "#workbooks";
}

// The editorial checklist is independent of the visible catalogue so a removed
// paper still appears as a gap. Only these seven English subject series are in scope.
const subjects = ["Accounting", "Business Studies", "Geography", "Life Sciences",
  "Mathematical Literacy", "Mathematics", "Physical Sciences"];
export const examChecklist = subjects.flatMap(subject => [1, 2].map(number => ({
  subject, number, id: "dbe-nsc-2025-nov-" + subject.toLowerCase().replaceAll(" ", "-") + "-paper-" + number,
  answerBook: ["Accounting", "Mathematical Literacy"].includes(subject) || (subject === "Mathematics" && number === 2),
  maps: subject !== "Geography" ? undefined : number === 1
    ? "Stellenbosch (3318DD and 3318 DD 18)" : "eMalahleni / Witbank (2529CC and 2529 CC 15)",
})));

export function examGaps(items: Resource[]) {
  const visible = new Map(items.map(item => [item.id, item]));
  return examChecklist.flatMap(({ id, subject, number, answerBook, maps }) => {
    const item = visible.get(id);
    const missing: string[] = [];
    if (!item) missing.push("Listing missing");
    else if (item.subject !== subject || item.year !== 2025 || item.session !== "November"
      || !item.levels?.includes("Grade 12") || item.type !== "Past paper set") missing.push("Check sitting and subject");
    else {
      const titles = item.assets?.filter(a => a.language?.includes("English")).map(a => a.title.toLowerCase()) ?? [];
      if (!titles.some(t => t.startsWith("question paper " + number + " "))) missing.push("Question paper");
      if (!titles.some(t => t.startsWith("memo " + number + " "))) missing.push("Memo");
      if (answerBook && !titles.some(t => t.startsWith("answer book " + number + " ") ||
        t.startsWith("paper " + number + " answerbook"))) missing.push("Answer book");
      if (maps) missing.push("Separate maps required · " + maps);
    }
    return missing.length ? [{ id, subject, number, listed: !!item, missing }] : [];
  });
}
