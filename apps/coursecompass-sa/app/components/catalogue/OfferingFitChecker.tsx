"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, CircleHelp, LockKeyhole, RotateCcw, Target, XCircle } from "lucide-react";
import { assessOffering, type CatalogueOffering } from "@/lib/catalogue/model";
import { parseFitMark, subjectLabel } from "@/lib/catalogue/fit-form";
import type { SubjectMark } from "@/lib/coursecompass";

const ids = ["home-language", "first-additional-language", "mathematics", "physical-sciences", "geography", "life-sciences", "life-orientation"];
const emptyMarks = () => Object.fromEntries(ids.map(id => [id, ""]));
type Assessment = ReturnType<typeof assessOffering>;

function MarkField({ id, label, value, error, hint, onChange, onBlur }: { id: string; label: string; value: string; error?: string; hint?: string; onChange: (value: string) => void; onBlur: () => void }) {
  return <div className={`cc-fit-field ${value.trim() && !error ? "has-value" : ""} ${error ? "is-invalid" : ""}`}>
    <label htmlFor={`fit-${id}`}>{label} <span>(%)</span></label>
    <div className="cc-fit-input-wrap"><input id={`fit-${id}`} name={id} type="number" inputMode="numeric" min="0" max="100" step="1" placeholder="e.g. 70" value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur} aria-invalid={Boolean(error)} aria-describedby={`fit-${id}-hint`} autoComplete="off" /><span aria-hidden="true">%</span></div>
    <small id={`fit-${id}-hint`} className={error ? "cc-fit-error" : "cc-fit-hint"}>{error ? <><AlertCircle size={14} aria-hidden="true" />{error}</> : hint ?? "Enter 0–100, or leave blank if unknown."}</small>
  </div>;
}

function FitResult({ result }: { result: Assessment }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); ref.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }, [result]);
  const title = result.status === "minimums_appear_met" ? "Recorded minimums appear met" : result.status === "minimums_not_met" ? "Some recorded minimums aren’t met" : "More information needed";
  const Icon = result.status === "minimums_appear_met" ? CheckCircle2 : result.status === "minimums_not_met" ? XCircle : CircleHelp;
  const groups = [
    { key: "gap", label: "Below minimum", Icon: XCircle, rows: result.requirementsNotMet },
    { key: "missing", label: "Needs information", Icon: CircleHelp, rows: result.missingInformation },
    { key: "met", label: "Minimum met", Icon: CheckCircle2, rows: result.requirementsMet },
  ];
  return <div ref={ref} tabIndex={-1} className={`cc-fit-result is-${result.status}`} aria-label="Academic fit result">
    <div className="cc-fit-result-heading"><Icon size={27} aria-hidden="true" /><div><span className="cc-course-eyebrow">YOUR COMPARISON</span><h3>{title}</h3></div><div className="cc-fit-score"><span>{result.scoreName}</span><strong>{result.scoreComplete ? result.score : "Incomplete"}</strong></div></div>
    <p>{result.notice}</p>
    <ul className="cc-fit-result-rows">{groups.flatMap(group => group.rows.map((text, index) => <li className={`is-${group.key}`} key={`${group.key}-${index}`}><group.Icon size={19} aria-hidden="true" /><div><strong>{group.label}</strong><span>{text}</span></div></li>))}</ul>
    <details className="cc-course-disclosure"><summary>How this score was calculated</summary><div><p>{result.calculationExplanation}</p>{result.warnings.length ? <ul>{result.warnings.map((warning, i) => <li key={i}>{warning}</li>)}</ul> : null}<Link className="cc-course-inline-link" href={`/resources/methodology#${result.offering.requirements.ruleId}`}>Open exactly this rule and its source</Link></div></details>
  </div>;
}

export function OfferingFitChecker({ offering }: { offering: CatalogueOffering }) {
  const [marks, setMarks] = useState<Record<string, string>>(emptyMarks), [errors, setErrors] = useState<Record<string, string>>({});
  const [system, setSystem] = useState("NSC"), [bachelors, setBachelors] = useState("");
  const [home, setHome] = useState("English Home Language"), [additional, setAdditional] = useState("Setswana First Additional Language");
  const [maths, setMaths] = useState("mathematics"), [result, setResult] = useState<Assessment | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const allowsTechnicalMaths = offering.requirements.subjects.some(item => item.alternativeSubjectIds?.includes("technical-mathematics"));
  function changeMark(id: string, value: string) {
    setMarks(previous => ({ ...previous, [id]: value })); setResult(null);
    if (submitted || errors[id]) setErrors(previous => ({ ...previous, [id]: parseFitMark(value).error ?? "" }));
  }
  function compare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitted(true);
    const nextErrors: Record<string, string> = {};
    const subjects: SubjectMark[] = [];
    for (const id of ids) {
      const parsed = parseFitMark(marks[id]);
      if (parsed.error) nextErrors[id] = parsed.error;
      if (parsed.mark !== undefined) subjects.push({ subjectId: id === "mathematics" ? maths : id, mark: parsed.mark, ...(id === "home-language" ? { subjectName: home } : id === "first-additional-language" ? { subjectName: additional } : {}) });
    }
    const languageName = (name: string) => name.replace(/ (Home|First Additional) Language$/, "");
    if (languageName(home) !== "Other" && languageName(home) === languageName(additional)) nextErrors.languages = "Choose different languages for Home Language and First Additional Language.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { setResult(null); requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); return; }
    setResult(assessOffering(offering, subjects, { qualificationSystem: system, bachelorsEntry: bachelors === "" ? undefined : bachelors === "yes" }));
  }
  function reset() { setMarks(emptyMarks()); setSystem("NSC"); setBachelors(""); setHome("English Home Language"); setAdditional("Setswana First Additional Language"); setMaths("mathematics"); setErrors({}); setResult(null); setSubmitted(false); formRef.current?.querySelector<HTMLElement>("select")?.focus(); }
  const markField = (id: string, label = subjectLabel(id), hint?: string) => <MarkField key={id} id={id} label={label} value={marks[id]} error={errors[id]} hint={hint} onChange={value => changeMark(id, value)} onBlur={() => setErrors(previous => ({ ...previous, [id]: parseFitMark(marks[id]).error ?? "" }))} />;
  return <section id="check-my-fit" className="cc-course-section cc-course-panel cc-fit-panel" tabIndex={-1} aria-labelledby="course-fit-heading">
    <div className="cc-course-section-heading"><span className="cc-course-heading-icon"><Target size={23} aria-hidden="true" /></span><div><span className="cc-course-eyebrow">A CLEARER STARTING POINT</span><h2 id="course-fit-heading">Check your academic fit</h2></div></div>
    <p>Compare your marks with this programme’s recorded academic minimums, using its institution’s APS method.</p>
    <div className="cc-fit-privacy"><LockKeyhole size={17} aria-hidden="true" /><span>Your marks stay in this page. They are not saved or sent. This does not submit an application.</span></div>
    <form ref={formRef} onSubmit={compare} noValidate>
      <fieldset className="cc-fit-fieldset"><legend>Your qualification</legend><p>Select your school qualification and bachelor’s-entry status.</p><div className="cc-fit-grid">
        <div className="cc-fit-field has-value"><label htmlFor="fit-system">School qualification</label><select id="fit-system" value={system} onChange={e => { setSystem(e.target.value); setResult(null); }}><option value="NSC">NSC</option><option value="IEB">IEB</option><option value="other">Other / assessment needed</option></select><small className="cc-fit-hint">Other qualifications need institutional assessment.</small></div>
        <div className={`cc-fit-field ${bachelors ? "has-value" : ""}`}><label htmlFor="fit-bachelors">Bachelor’s-entry certificate</label><select id="fit-bachelors" value={bachelors} onChange={e => { setBachelors(e.target.value); setResult(null); }} aria-describedby="fit-bachelors-hint"><option value="">Not confirmed</option><option value="yes">Yes — bachelor’s entry</option><option value="no">No</option></select><small id="fit-bachelors-hint" className="cc-fit-hint">Does your certificate grant admission to bachelor’s studies?</small></div>
      </div></fieldset>
      <fieldset className="cc-fit-fieldset"><legend>Your languages</legend><p>Choose the actual language for each mark. Language-of-instruction conditions still apply.</p><div className="cc-fit-grid">
        <div className="cc-fit-language-group"><div className="cc-fit-field has-value"><label htmlFor="fit-home-language-choice">Home language</label><select id="fit-home-language-choice" value={home} aria-invalid={Boolean(errors.languages)} aria-describedby={errors.languages ? "fit-language-error" : undefined} onChange={e => { setHome(e.target.value); setResult(null); setErrors(previous => ({ ...previous, languages: "" })); }}><option>English Home Language</option><option>Afrikaans Home Language</option><option>Setswana Home Language</option><option>Other Home Language</option></select></div>{markField("home-language", "Home language mark")}</div>
        <div className="cc-fit-language-group"><div className="cc-fit-field has-value"><label htmlFor="fit-additional-language">First additional language</label><select id="fit-additional-language" value={additional} aria-invalid={Boolean(errors.languages)} aria-describedby={errors.languages ? "fit-language-error" : undefined} onChange={e => { setAdditional(e.target.value); setResult(null); setErrors(previous => ({ ...previous, languages: "" })); }}><option>Setswana First Additional Language</option><option>English First Additional Language</option><option>Afrikaans First Additional Language</option><option>Other First Additional Language</option></select></div>{markField("first-additional-language", "First additional language mark")}</div>
      </div>{errors.languages ? <p id="fit-language-error" className="cc-fit-error" role="alert"><AlertCircle size={16} aria-hidden="true" />{errors.languages}</p> : null}</fieldset>
      <fieldset className="cc-fit-fieldset"><legend>Your subject marks</legend><p>Use whole percentages from 0 to 100. A blank mark stays missing; 0 is a recorded zero.</p>
        {allowsTechnicalMaths ? <div className="cc-fit-field cc-fit-maths-type has-value"><label htmlFor="fit-maths-type">Mathematics subject</label><select id="fit-maths-type" value={maths} onChange={e => { setMaths(e.target.value); setResult(null); }}><option value="mathematics">Mathematics</option><option value="technical-mathematics">Technical Mathematics</option></select></div> : null}
        <div className="cc-fit-grid">{ids.slice(2).map(id => markField(id, id === "mathematics" ? subjectLabel(maths) : subjectLabel(id), id === "life-orientation" ? "Treatment differs by institution; the recorded method is used." : undefined))}</div>
        <p className="cc-fit-more-subjects">Different elective subjects? <Link href="/aps-calculator">Use the full APS calculator</Link>.</p>
      </fieldset>
      <div className="cc-fit-submit"><button className="button button-primary" type="submit"><Target size={18} aria-hidden="true" />Compare my marks</button><button className="cc-fit-reset" type="button" onClick={reset}><RotateCcw size={16} aria-hidden="true" />Clear entries</button></div>
      {Object.values(errors).some(Boolean) ? <p className="cc-fit-error" role="alert">Check the highlighted fields before comparing.</p> : null}
    </form>
    <div aria-live="polite" aria-atomic="false">{result ? <FitResult result={result} /> : null}</div>
  </section>;
}
