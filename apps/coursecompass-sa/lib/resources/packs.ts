import { getResource, type Resource } from "./catalogue";
import { examChecklist } from "./study";

export type Selection = { grade: string; subject: string; paper: string; language: string; session: string };
export const packKeys = ["grade", "subject", "paper", "language", "session"] as const;
export const packPath = "/resources/study-pack";
export const packHref = (selection: Selection) => packPath + "?" + new URLSearchParams(selection);
export type DocumentAsset = NonNullable<Resource["assets"]>[number];

function matchesLanguage(asset: DocumentAsset, language: string) {
  return asset.language?.split(/\s+(?:and|&)\s+/i).includes(language);
}

// Only use reviewed sets. A corrected sitting or subject cannot inherit the old
// PDFs without review. A bilingual memo never establishes paper availability.
export function studyPacks(item: Resource) {
  const original = getResource(item.id);
  const grade = item.levels?.[0];
  const subject = item.subject;
  const paper = item.id.match(/-paper-(\d+)$/)?.[1];
  if (!original || item.archived || item.collection !== "past-papers" || item.type !== "Past paper set"
      || item.access !== "publisher-pdf" || !grade || !subject || !item.year || !item.session || !paper
      || original.subject !== subject || original.year !== item.year || original.session !== item.session
      || original.levels?.[0] !== grade || item.levels?.length !== 1 || item.title !== original.title) return [];

  const expectation = examChecklist.find(e => e.id === item.id);
  return (item.languages ?? []).flatMap(language => {
    const assets = item.assets?.filter(asset => matchesLanguage(asset, language)) ?? [];
    const find = (expression: string) => {
      const matches = assets.filter(a => new RegExp("^(" + expression + ")(?:\\s|$)", "i").test(a.title));
      return matches.length === 1 ? matches[0] : undefined;
    };
    const question = find("Question paper " + paper);
    if (!question) return [];
    const memo = find("Memo " + paper);
    const book = find("Answer book " + paper + "|Paper " + paper + " Answerbook");
    const missing = [];
    if (!memo) missing.push("Matching memo unavailable");
    if (!book && expectation?.answerBook) missing.push("Separate answer book unavailable");
    const selection = { grade, subject, paper, language, session: item.session + " " + item.year };
    const documents = [question, book, memo].filter((a): a is DocumentAsset => !!a);
    const steps = [
      ...(expectation?.maps ? [{ id: "maps", label: "Get both maps from my teacher" }] : []),
      ...(book || expectation?.answerBook ? [{ id: "book", label: "Prepare the answer book" }] : []),
      { id: "paper", label: "Complete the paper without the memo" },
      { id: "mark", label: "Mark my answers using the memo" },
      { id: "review", label: "Redo the questions I missed" },
    ];
    return [{ selection, documents, missing, maps: expectation?.maps, steps, resource: item,
      formulaSheet: item.id === "dbe-nsc-2025-nov-accounting-paper-2" }];
  });
}
export type StudyPack = ReturnType<typeof studyPacks>[number];

export function selectPack(packs: StudyPack[], params: Record<string, string | string[] | undefined>) {
  if (!packKeys.some(k => params[k] !== undefined)) return packs[0];
  const matches = packs.filter(({ selection }) => packKeys.every(k => params[k] === selection[k]));
  return matches.length === 1 ? matches[0] : undefined;
}

export function relatedGuides(items: Resource[], year: number | null, institutions: string[], provider?: string) {
  if (!year) return [];
  return items.filter(item => !item.archived && item.year === year && item.sourceUrl.startsWith("https:")
    && (item.access === "publisher-page" || item.access === "publisher-pdf")
    && ((item.institution && institutions.includes(item.institution)
      && (item.collection === "prospectuses" || item.collection === "funding"))
      || (!item.institution && item.collection === "funding" && item.publisher === provider)))
    .map(({ id, title }) => ({ id, title }));
}
