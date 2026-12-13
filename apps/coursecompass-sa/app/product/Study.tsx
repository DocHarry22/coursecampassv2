import { BookOpen, Files, GraduationCap, ListChecks } from "lucide-react";
import type { Actions } from "./ToolFinder";
import "./study.css";

export type StudySummary = {
  total: number; papers: number; paired: number; subjects: number; prospectuses: number; direct: number;
  mapsMissing: boolean; finder: string | null; paperUrl: string; prospectusUrl: string;
};

export function Study({ summary, actions, visible }: { summary: StudySummary | null; actions: Actions; visible: string[] }) {
  const library = visible.includes("resource_library") && actions.resource_library.action === "open";
  const packs = visible.includes("study_pack") && actions.study_pack.action === "open";
  if (!library && !packs) return null;
  if (!summary) return <section className="study-links" id="study">
    <h2>Study</h2><p role="status">Resource counts are temporarily unavailable. <button onClick={() => location.reload()}>Try again</button></p>
  </section>;
  const { total, papers, paired, subjects, prospectuses, direct, mapsMissing, finder, paperUrl, prospectusUrl } = summary;
  return <section className="study-links" id="study" aria-labelledby="study-heading">
    <header><h2 id="study-heading">Study</h2><span>Free · Open without signing in</span></header>
    <p>Save data by opening files individually. Check sizes where listed and print your checklist for offline study.</p>
    <div className="study-grid">
      {library && <a href={paperUrl}>
        <Files aria-hidden="true" /><h3>Find past papers and memos</h3>
        <p>{papers} paper sets · {paired} with matching memos. Filter by subject, grade, language or year.</p>
      </a>}
      {packs && <a href={actions.study_pack.href!}>
        <ListChecks aria-hidden="true" /><h3>Build a study pack</h3>
        <p>{subjects} subjects. Match a memo and answer book where available.{mapsMissing && " Geography maps are missing."}</p>
      </a>}
      {library && <a href={prospectusUrl}>
        <GraduationCap aria-hidden="true" /><h3>Find a prospectus</h3>
        <p>{prospectuses} editions, including archives. {direct} with PDFs. Check the intake year.</p>
      </a>}
    </div>
    {library && <nav aria-label="More study resources">
      {finder && <a href={finder}><BookOpen size={19} aria-hidden="true" />Grades 1–3 workbooks by language</a>}
      <a href={actions.resource_library.href!}>All {total} resources and directories</a>
    </nav>}
  </section>;
}
