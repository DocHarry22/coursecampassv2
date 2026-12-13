import { BookOpen, Calculator, ExternalLink, Sprout } from "lucide-react";
import { grades, languages, workbookPath, workbookSelection } from "@/lib/resources/study";

type Params = Record<string, string | string[] | undefined>;

export function WorkbookFinder({ params, source }: { params: Params; source: string }) {
  const { grade, language, rows } = workbookSelection(
    typeof params.grade === "string" ? params.grade : undefined,
    typeof params.language === "string" ? params.language : undefined,
  );
  const index = source.split("#")[0];
  return <section id="workbooks" className="section-shell resource-shell workbook-finder" aria-labelledby="finder-title">
    <h2 id="finder-title">Find a workbook for Grades 1–3</h2>
    <form method="get" action={workbookPath + "#workbooks"}>
      <label>Grade
        <select name="grade" defaultValue={grade}>
          {grades.map(g => <option key={g} value={g}>Grade {g}</option>)}
        </select>
      </label>
      <label>Language
        <select name="language" defaultValue={language}>
          {languages.map(l => <option key={l}>{l}</option>)}
        </select>
      </label>
      <button className="button button-primary" type="submit">Show workbooks</button>
    </form>
    <h3>Grade {grade} · {language}</h3>
    <p>Choose a subject, then select <strong>Download</strong> beside your language on the Department of Basic Education (DBE) page. Look for the section and row shown below.</p>
    <ul className="workbook-options">
      {rows.map(({ subject, name, heading, mb }) => {
        const Icon = subject === "Literacy" ? BookOpen : subject === "Numeracy" ? Calculator : Sprout;
        return <li key={subject + name}>
          <Icon size={22} aria-hidden="true" />
          <div><strong>{heading}</strong><span>{name} · {mb} MB</span>
            {name === "English FAL" ? <span>First Additional Language</span> : null}</div>
          <a href={index + "#:~:text=" + encodeURIComponent(heading)} target="_blank" rel="noreferrer"
            aria-label={"Find " + heading + " in " + name + " on DBE (new tab)"}>
            Find on DBE <ExternalLink size={16} aria-hidden="true"/>
          </a>
        </li>;
      })}
    </ul>
    <p>Sizes come from the DBE index, checked 12 December 2026. Confirm the edition and file size before downloading on mobile data.</p>
  </section>;
}
