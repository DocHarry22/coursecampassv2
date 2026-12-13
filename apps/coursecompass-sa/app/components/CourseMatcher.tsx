"use client";
import {learnerStorage} from "@/lib/access/storage";

import { SaveMarks } from "./SaveMarks";
import { CatalogueMatches } from "./catalogue/CatalogueEligibility";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  admissionSourceStatus,
  assessOfficialProgrammes,
  calculateAllAdmissionScores,
  type AdmissionScoreResult,
  type OfficialProgrammeAssessment,
} from "@/lib/admission-rules";
import {
  ADMISSION_GUIDANCE_NOTICE,
  DEMONSTRATION_DATA_NOTICE,
  applicationDeadlines,
  calculateAps,
  canonicalSubjectId,
  fundingOpportunities,
  institutions,
  isSubjectMarks,
  interestQuestions,
  matchCareers,
  matchProgrammes,
  nscSubjects,
  provinces,
  type ApsResult,
  type CareerMatchResult,
  type InterestAnswer,
  type ProgrammeMatchResult,
  type Province,
  type StudyRoute,
  type SubjectMark,
} from "@/lib/coursecompass";

type ExamStage = "grade-11" | "grade-12-trial" | "final-nsc";
type InterestScore = 1 | 3 | 5;
type EnglishSubjectId = "" | "home-language" | "first-additional-language";

interface SubjectRow {
  id: string;
  subjectId: string;
  customName: string;
  mark: string;
}

interface MatcherResults {
  aps: ApsResult;
  institutionScores: AdmissionScoreResult[];
  officialProgrammeAssessments: OfficialProgrammeAssessment[];
  programmeMatches: ProgrammeMatchResult[];
  careerMatches: CareerMatchResult[];
  subjects: SubjectMark[];
  generatedAt: string;
}

interface CourseMatcherProps {
  mode?: "full" | "aps";
}

const stepLabels = ["Academic profile", "Career interests", "Preferences", "Review"];
const interestIds = [
  "machines",
  "mathematics",
  "laboratory",
  "computing",
  "design",
  "mining",
  "environment",
  "water",
  "hands-on",
  "field-work",
];

const initialSubjectIds = [
  "home-language",
  "first-additional-language",
  "mathematics",
  "life-orientation",
  "physical-sciences",
  "geography",
  "information-technology",
];

const exampleMarks: Record<string, number> = {
  "home-language": 68,
  "first-additional-language": 64,
  mathematics: 66,
  "life-orientation": 78,
  "physical-sciences": 63,
  geography: 61,
  "information-technology": 72,
};

function makeInitialRows(withExample = false): SubjectRow[] {
  return initialSubjectIds.map((subjectId, index) => ({
    id: `subject-${index + 1}`,
    subjectId,
    customName: "",
    mark: withExample ? String(exampleMarks[subjectId]) : "",
  }));
}

function formatLabel(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusLabel(status: ProgrammeMatchResult["eligibilityStatus"]) {
  switch (status) {
    case "eligible": return "Appears to meet example";
    case "almost_eligible": return "Close to the example";
    case "alternative": return "Alternative route";
    case "not_eligible": return "Example gaps remain";
    default: return "Not enough verified data";
  }
}

function statusClass(status: ProgrammeMatchResult["eligibilityStatus"]) {
  if (status === "eligible") return "status-eligible";
  if (status === "almost_eligible") return "status-close";
  if (status === "alternative") return "status-alternative";
  return "status-unknown";
}

function selectProgrammeMix(matches: ProgrammeMatchResult[]) {
  const selected: ProgrammeMatchResult[] = [];
  const order: ProgrammeMatchResult["eligibilityStatus"][] = [
    "eligible",
    "almost_eligible",
    "alternative",
    "unknown",
    "not_eligible",
  ];
  for (const status of order) {
    const match = matches.find((item) => item.eligibilityStatus === status && !selected.includes(item));
    if (match) selected.push(match);
    if (selected.length === 3) return selected;
  }
  for (const match of matches) {
    if (!selected.includes(match)) selected.push(match);
    if (selected.length === 3) break;
  }
  return selected;
}

export function CourseMatcher({ mode = "full" }: CourseMatcherProps) {
  const [step, setStep] = useState(1);
  const [examStage, setExamStage] = useState<ExamStage>("grade-11");
  const [englishSubjectId, setEnglishSubjectId] = useState<EnglishSubjectId>("");
  const [subjectRows, setSubjectRows] = useState<SubjectRow[]>(() => makeInitialRows());
  const [errors, setErrors] = useState<string[]>([]);
  const [interestScores, setInterestScores] = useState<Record<string, InterestScore>>(() =>
    Object.fromEntries(interestIds.map((id) => [id, 3])) as Record<string, InterestScore>,
  );
  const [preferredRoute, setPreferredRoute] = useState<StudyRoute | "either">("either");
  const [preferredProvince, setPreferredProvince] = useState<Province | "">("");
  const [relocation, setRelocation] = useState<"yes" | "no" | "unsure">("unsure");
  const [results, setResults] = useState<MatcherResults | null>(null);
  const rowCounter = useRef(8);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const raw = learnerStorage(true).getItem("coursecompass:profile-prefill");
      if (!raw) return;
      learnerStorage(true).removeItem("coursecompass:profile-prefill");
      try {
        const saved = JSON.parse(raw) as { examStage?: unknown; subjects?: unknown };
        if (!isSubjectMarks(saved.subjects)) return;
        const rows = saved.subjects.map((subject, index) => {
          const known = nscSubjects.some((item) => item.id === subject.subjectId);
          return {
            id: `subject-${index + 1}`,
            subjectId: known ? subject.subjectId : "custom",
            customName: known ? "" : subject.subjectName ?? subject.subjectId,
            mark: String(subject.mark),
          };
        });
        setSubjectRows(rows);
        rowCounter.current = rows.length + 1;
        const english = saved.subjects.find((subject) => /\benglish\b/i.test(subject.subjectName ?? ""));
        setEnglishSubjectId(english?.subjectId === "home-language" ? "home-language" : english?.subjectId === "first-additional-language" ? "first-additional-language" : "");
        setExamStage(saved.examStage === "Grade 11 final marks" ? "grade-11" : saved.examStage === "Final NSC results" ? "final-nsc" : "grade-12-trial");
        setErrors([]);
      } catch {
        // Ignore malformed session-only handoff data and keep the empty form.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedQuestions = useMemo(
    () => interestQuestions.filter((question) => interestIds.includes(question.id)),
    [],
  );

  function updateSubjectRow(id: string, patch: Partial<SubjectRow>) {
    setSubjectRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function addSubjectRow() {
    const id = `subject-${rowCounter.current++}`;
    setSubjectRows((current) => [...current, { id, subjectId: "", customName: "", mark: "" }]);
  }

  function removeSubjectRow(id: string) {
    setSubjectRows((current) => current.filter((row) => row.id !== id));
  }

  function loadExampleProfile() {
    setSubjectRows(makeInitialRows(true));
    setExamStage("grade-12-trial");
    setEnglishSubjectId("first-additional-language");
    setErrors([]);
  }

  function toSubjectMarks() {
    return subjectRows.map((row) => ({
      subjectId: row.subjectId === "custom" ? row.customName.trim() : row.subjectId,
      ...(row.subjectId === "custom"
        ? { subjectName: row.customName.trim() }
        : row.subjectId === englishSubjectId
          ? { subjectName: englishSubjectId === "home-language" ? "English Home Language" : "English First Additional Language" }
          : {}),
      mark: Number(row.mark),
    } satisfies SubjectMark));
  }

  function validateAcademicProfile() {
    const nextErrors: string[] = [];
    const seen = new Set<string>();
    let hasHomeLanguage = false;
    let hasAdditionalLanguage = false;
    let hasLifeOrientation = false;
    let hasMathematics = false;
    let hasMathsLiteracy = false;

    if (subjectRows.length < 7) nextErrors.push("Add at least seven NSC subjects for a useful comparison.");

    subjectRows.forEach((row, index) => {
      const label = row.subjectId === "custom" ? row.customName.trim() : row.subjectId;
      if (!label) nextErrors.push(`Choose or name subject ${index + 1}.`);
      const mark = Number(row.mark);
      if (row.mark.trim() === "" || !Number.isFinite(mark)) nextErrors.push(`Enter a percentage mark for subject ${index + 1}.`);
      else if (mark < 0 || mark > 100) nextErrors.push(`Subject ${index + 1} must have a mark from 0 to 100.`);

      if (label) {
        const canonical = canonicalSubjectId(label);
        if (seen.has(canonical)) nextErrors.push(`${formatLabel(canonical)} is entered more than once.`);
        seen.add(canonical);
        hasHomeLanguage ||= canonical === "home-language";
        hasAdditionalLanguage ||= canonical === "first-additional-language";
        hasLifeOrientation ||= canonical === "life-orientation";
        hasMathematics ||= canonical === "mathematics";
        hasMathsLiteracy ||= canonical === "mathematical-literacy";
      }
    });

    if (!hasHomeLanguage) nextErrors.push("Add a Home Language mark.");
    if (!hasAdditionalLanguage) nextErrors.push("Add a First Additional Language mark.");
    if (!hasLifeOrientation) nextErrors.push("Add a Life Orientation mark, even though many example APS methods exclude it.");
    if (!hasMathematics && !hasMathsLiteracy) nextErrors.push("Add Mathematics or Mathematical Literacy.");
    if (hasMathematics && hasMathsLiteracy) nextErrors.push("Choose either Mathematics or Mathematical Literacy for this profile, not both.");

    setErrors(Array.from(new Set(nextErrors)));
    return nextErrors.length === 0;
  }

  function nextStep() {
    if (step === 1 && !validateAcademicProfile()) return;
    setErrors([]);
    setStep((current) => Math.min(4, current + 1));
  }

  function previousStep() {
    setErrors([]);
    setStep((current) => Math.max(1, current - 1));
  }

  function buildPreferences() {
    return {
      ...(preferredRoute === "either" ? {} : { studyRoutes: [preferredRoute] }),
      ...(preferredProvince ? { provinces: [preferredProvince] } : {}),
      ...(relocation === "unsure" ? {} : { willingToRelocate: relocation === "yes" }),
    };
  }

  function buildInterestAnswers(): InterestAnswer[] {
    return selectedQuestions.map((question) => ({
      questionId: question.id,
      score: interestScores[question.id] ?? 3,
    }));
  }

  function generateResults() {
    if (!validateAcademicProfile()) {
      setStep(1);
      return;
    }
    const subjects = toSubjectMarks();
    const interestAnswers = buildInterestAnswers();
    const preferences = buildPreferences();
    const aps = calculateAps({ subjects, methodId: "general-demo" });
    const institutionScores = calculateAllAdmissionScores(subjects);
    const officialProgrammeAssessments = assessOfficialProgrammes(subjects);
    const programmeMatches = matchProgrammes({ subjects, interestAnswers, preferences });
    const careerMatches = matchCareers({ subjects, interestAnswers, preferences });
    setResults({
      aps,
      institutionScores,
      officialProgrammeAssessments,
      programmeMatches,
      careerMatches,
      subjects,
      generatedAt: new Date().toLocaleDateString("en-ZA", { year: "numeric", month: "long", day: "numeric" }),
    });
    setErrors([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startOver() {
    setResults(null);
    setStep(1);
    setExamStage("grade-11");
    setEnglishSubjectId("");
    setSubjectRows(makeInitialRows());
    setInterestScores(Object.fromEntries(interestIds.map((id) => [id, 3])) as Record<string, InterestScore>);
    setPreferredRoute("either");
    setPreferredProvince("");
    setRelocation("unsure");
    setErrors([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (results) {
    return (
      <MatcherResultsView
        examStage={examStage}
        onEdit={() => { setResults(null); setStep(1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        onStartOver={startOver}
        results={results}
      />
    );
  }

  return (
    <section className="section-shell matcher-shell">
      <div className="matcher-intro">
        <div>
          <span className="section-number">FREE GUEST TOOL · ABOUT 5 MINUTES</span>
          <h1>{mode === "aps" ? <>See how your marks turn into <em>an APS estimate.</em></> : <>Find routes that fit your marks <em>and interests.</em></>}</h1>
          <p>{mode === "aps" ? "Build an academic profile, compare source-linked institution methods and see every included subject." : "Add your latest marks, answer ten quick interest prompts and see ranked career and study-path examples with every gap explained."}</p>
        </div>
        <div className="matcher-trust">
          {mode!=="aps" && <a href="/product/career-guidance#route-advice">Explore published routes without marks</a>}
          <strong>Private by default</strong>
          <span>No name, ID number, email or account. Your answers stay in this page and disappear when you close or refresh it.</span>
        </div>
      </div>

      <div className="matcher-layout">
        <nav className="progress-rail" aria-label="Matcher progress">
          {stepLabels.map((label, index) => {
            const number = index + 1;
            return (
              <div className={`progress-step ${step === number ? "is-active" : ""} ${step > number ? "is-complete" : ""}`} key={label} aria-current={step === number ? "step" : undefined}>
                <span aria-hidden="true">{step > number ? "✓" : `0${number}`}</span><span>{label}</span>
              </div>
            );
          })}
        </nav>

        <div className="matcher-panel">
          <div className="screen-reader-status" aria-live="polite">Step {step} of 4: {stepLabels[step - 1]}</div>

          {step === 1 ? (
            <>
              <div className="panel-header"><span className="section-number">STEP 01 / ACADEMICS</span><h2>Add your latest subject marks</h2><p>Use your most recent full set of marks. You can edit every field before generating results.</p></div>
              <div className="panel-body">
                {errors.length ? <div className="error-summary" role="alert"><strong>Please check the following:</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></div> : null}
                <div className="field-grid">
                  <div className="field"><label htmlFor="exam-stage">Which marks are these?</label><select id="exam-stage" value={examStage} onChange={(event) => setExamStage(event.target.value as ExamStage)}><option value="grade-11">Grade 11 final marks</option><option value="grade-12-trial">Grade 12 trial marks</option><option value="final-nsc">Final NSC results</option></select></div>
                  <div className="field"><label htmlFor="english-subject">Which result is English?</label><select id="english-subject" onChange={(event) => setEnglishSubjectId(event.target.value as EnglishSubjectId)} value={englishSubjectId}><option value="">I do not take English / not sure</option><option value="home-language">English Home Language</option><option value="first-additional-language">English First Additional Language</option></select></div>
                  <div className="field"><span className="field-label">Want to see how it works?</span><button className="button button-outline" onClick={loadExampleProfile} type="button">Load an example profile</button></div>
                </div>

                <div className="subject-table-wrap">
                  <table className="subject-table">
                    <thead><tr><th scope="col">Subject</th><th scope="col">Mark %</th><th scope="col"><span className="screen-reader-status">Actions</span></th></tr></thead>
                    <tbody>
                      {subjectRows.map((row, index) => (
                        <tr key={row.id}>
                          <td>
                            <label className="screen-reader-status" htmlFor={`${row.id}-subject`}>Subject {index + 1}</label>
                            <select id={`${row.id}-subject`} value={row.subjectId} onChange={(event) => updateSubjectRow(row.id, { subjectId: event.target.value, customName: event.target.value === "custom" ? row.customName : "" })}>
                              <option value="">Choose a subject</option>
                              {nscSubjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
                              <option value="custom">Other / custom subject</option>
                            </select>
                            {row.subjectId === "custom" ? <><label className="screen-reader-status" htmlFor={`${row.id}-custom`}>Custom subject name</label><input id={`${row.id}-custom`} placeholder="Type the subject name" style={{ marginTop: "0.45rem" }} value={row.customName} onChange={(event) => updateSubjectRow(row.id, { customName: event.target.value })} /></> : null}
                          </td>
                          <td><label className="screen-reader-status" htmlFor={`${row.id}-mark`}>Percentage mark for subject {index + 1}</label><input id={`${row.id}-mark`} inputMode="decimal" max="100" min="0" placeholder="0–100" type="number" value={row.mark} onChange={(event) => updateSubjectRow(row.id, { mark: event.target.value })} /></td>
                          <td><button className="icon-button" disabled={subjectRows.length <= 7} onClick={() => removeSubjectRow(row.id)} type="button"><span aria-hidden="true">×</span><span className="screen-reader-status">Remove subject {index + 1}</span></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div><button className="button button-ghost" onClick={addSubjectRow} type="button">+ Add another subject</button></div>
                <p className="helper-text">Mathematics and Mathematical Literacy are different subjects. Identifying English lets institution-specific language rules use the correct result. Life Orientation is included only where the published method allows it.</p>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div className="panel-header"><span className="section-number">STEP 02 / INTERESTS</span><h2>What kind of problems feel interesting?</h2><p>This is a short preference check, not a psychometric or personality test.</p></div>
              <div className="panel-body"><div className="interest-grid">{selectedQuestions.map((question) => <fieldset className="interest-card" key={question.id}><legend>{question.prompt}</legend><div className="interest-options">{([1, 3, 5] as const).map((score) => <label key={score}><input checked={interestScores[question.id] === score} name={`interest-${question.id}`} onChange={() => setInterestScores((current) => ({ ...current, [question.id]: score }))} type="radio" value={score} />{score === 1 ? "Not for me" : score === 3 ? "Maybe" : "Yes"}</label>)}</div></fieldset>)}</div></div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div className="panel-header"><span className="section-number">STEP 03 / PREFERENCES</span><h2>What should your route look like?</h2><p>Preferences improve ranking but never override an academic requirement.</p></div>
              <div className="panel-body">
                <fieldset className="field"><legend>Preferred study route</legend><div className="choice-grid">{([ ["either", "Show any suitable route"], ["university", "University"], ["university_of_technology", "University of technology"], ["tvet", "TVET college"], ["apprenticeship", "Apprenticeship / artisan"] ] as const).map(([value, label]) => <label className="choice-card" key={value}><input checked={preferredRoute === value} name="route" onChange={() => setPreferredRoute(value)} type="radio" value={value} /><span>{label}</span></label>)}</div></fieldset>
                <div className="field-grid"><div className="field"><label htmlFor="province">Preferred province (optional)</label><select id="province" value={preferredProvince} onChange={(event) => setPreferredProvince(event.target.value as Province | "")}><option value="">No preference</option>{provinces.map((province) => <option key={province} value={province}>{province}</option>)}</select></div><fieldset className="field"><legend>Could you relocate?</legend><div className="choice-grid">{([ ["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"] ] as const).map(([value, label]) => <label className="choice-card" key={value}><input checked={relocation === value} name="relocation" onChange={() => setRelocation(value)} type="radio" value={value} /><span>{label}</span></label>)}</div></fieldset></div>
              </div>
            </>
          ) : null}

          {step === 4 ? (
            <>
              <div className="panel-header"><span className="section-number">STEP 04 / REVIEW</span><h2>Ready for your route map?</h2><p>Review the summary, then generate your CourseCompass estimate and matches.</p></div>
              <div className="panel-body">
                <div className="review-list"><div className="review-row"><span>Marks stage</span><strong>{formatLabel(examStage)}</strong></div><div className="review-row"><span>English result</span><strong>{englishSubjectId === "home-language" ? "Home Language" : englishSubjectId === "first-additional-language" ? "First Additional Language" : "Not identified"}</strong></div><div className="review-row"><span>Subjects added</span><strong>{subjectRows.length}</strong></div><div className="review-row"><span>Preferred route</span><strong>{preferredRoute === "either" ? "Any suitable route" : formatLabel(preferredRoute)}</strong></div><div className="review-row"><span>Province</span><strong>{preferredProvince || "No preference"}</strong></div><div className="review-row"><span>Relocation</span><strong>{formatLabel(relocation)}</strong></div></div>
                <div className="privacy-confirm"><span aria-hidden="true">◇</span><div><strong>Your answers stay here until you choose to save marks.</strong><p className="helper-text">The page calculates cited institution methods locally and keeps exploratory catalogue records clearly labelled. This is guidance, not an admission decision.</p></div></div>
                <div className="preview-notice"><strong>Before you continue</strong><span>{DEMONSTRATION_DATA_NOTICE}</span></div>
              </div>
            </>
          ) : null}

          <div className="panel-actions">
            <button className="button button-ghost" disabled={step === 1} onClick={previousStep} type="button">← Back</button>
            {step < 4 ? <button className="button button-primary" onClick={nextStep} type="button">Continue <span aria-hidden="true">→</span></button> : <button className="button button-primary" onClick={generateResults} type="button">Generate my route map <span aria-hidden="true">↗</span></button>}
          </div>
        </div>
      </div>
    </section>
  );
}

function MatcherResultsView({ results, examStage, onEdit, onStartOver }: { results: MatcherResults; examStage: ExamStage; onEdit: () => void; onStartOver: () => void }) {
  const displayedProgrammes = selectProgrammeMix(results.programmeMatches);
  const displayedCareers = results.careerMatches.slice(0, 3);
  const actionItems = Array.from(new Set(displayedProgrammes.flatMap((match) => [
    ...match.gaps.slice(0, 1).map((gap) => gap.action),
    ...match.recommendations.slice(0, 1),
  ]))).slice(0, 5);
  const funding = fundingOpportunities.filter((item) => item.isActive).slice(0, 2);
  const deadlines = applicationDeadlines.slice(0, 2);
  const officialMatches = results.officialProgrammeAssessments.slice(0, 6);

  return (
    <section className="section-shell matcher-shell" aria-live="polite">
      <div className="print-only"><h1>CourseCompass SA — personalised study and career report</h1><p>Anonymous learner · Generated {results.generatedAt} · {formatLabel(examStage)} marks</p></div>
      <div className="results-shell">
        <div className="results-hero">
          <div><span className="section-number section-number-light">YOUR COURSECOMPASS ESTIMATE</span><h1 className="results-title">Your marks point to <em>more than one route.</em></h1><p>Official score and programme cards cite the applicable source and year. Career and alternative-route matches use a clearly labelled exploratory catalogue.</p></div>
          <div className="aps-score-card"><div><span>General APS estimate</span><strong>{results.aps.score}</strong><small>{results.aps.includedSubjectCount} of {results.aps.requiredSubjectCount} subjects included</small></div></div>
        </div>

        <div className="preview-notice"><strong>Mixed data status</strong><span>Institution score cards identify their official source and year. {DEMONSTRATION_DATA_NOTICE} {ADMISSION_GUIDANCE_NOTICE}</span></div>

        <section className="results-section">
          <div className="results-section-heading"><div><span className="section-number">HOW THE SCORE WAS BUILT</span><h2>Subject-by-subject points</h2></div><span className="data-chip">Demonstration method</span></div>
          <p>{results.aps.calculationExplanation}</p>
          <div className="score-breakdown">{results.aps.includedSubjects.map((subject) => <div className="score-item" key={`${subject.subjectId}-${subject.mark}`}><span>{subject.subjectName} · {subject.mark}%</span><strong>{subject.points} pts</strong></div>)}</div>
          {results.aps.excludedSubjects.length ? <details style={{ marginTop: "1rem" }}><summary><strong>See excluded subjects ({results.aps.excludedSubjects.length})</strong></summary><ul>{results.aps.excludedSubjects.map((subject) => <li key={`${subject.subjectId}-${subject.mark}`}>{subject.subjectName}: {subject.mark}% — {subject.reason === "life_orientation_excluded" ? "Life Orientation excluded by this method" : formatLabel(subject.reason ?? "excluded")}</li>)}</ul></details> : null}
        </section>

        <section className="results-section">
          <div className="results-section-heading"><div><span className="section-number">OFFICIAL INSTITUTION METHODS</span><h2>One profile, many different scores</h2></div><Link className="text-link no-print" href="/aps-methods">Compare methods →</Link></div>
          <p>These calculations follow each source-linked method separately. A score is marked incomplete when the formula needs a subject that is missing from your profile.</p>
          <div className="institution-score-grid">
            {results.institutionScores.map((result) => (
              <article className={`institution-score-card ${result.rule.confidence === "verified" ? "is-verified" : "is-pending"}`} key={result.rule.id}>
                <div><span className="card-kicker">{result.rule.abbreviation} · {result.rule.source.academicYear ?? "Policy"}</span><span className="data-chip">{result.rule.confidence !== "verified" ? "Pending verification" : admissionSourceStatus(result.rule.source) === "review_due" ? "Source review due" : "Source checked"}</span></div>
                <h3>{result.rule.scoreName}</h3><Link className="text-link no-print" href={`/resources/methodology#${result.rule.id}`}>How this score is calculated</Link>
                {result.score === null ? <strong className="institution-score-value">—</strong> : <strong className="institution-score-value">{result.score}<small>{result.maximumScore ? ` / ${result.maximumScore}` : ""}</small></strong>}
                <p>{result.score === null ? result.explanation : result.isComplete ? "Complete calculation for the subjects supplied." : "Partial calculation — add the required subjects before using it for comparison."}</p>
                <p className="helper-text">Last checked {result.rule.source.lastVerifiedAt}. {admissionSourceStatus(result.rule.source) === "review_due" ? "Confirm the current formula with the institution." : "Verify the latest admissions notice before applying."}</p><a href={result.rule.source.url} rel="noreferrer" target="_blank">Official source ↗</a>
              </article>
            ))}
          </div>
        </section>

        <CatalogueMatches subjects={results.subjects} />
        <section className="results-section">
          <div className="results-section-heading"><div><span className="section-number">SOURCE-LINKED PROGRAMME EXAMPLES</span><h2>Compare marks with recorded requirements</h2></div><span className="data-chip">2026–2027 sources</span></div>
          <div className="match-grid">
            {officialMatches.map((assessment) => {
              const label = assessment.status === "appears_met" ? "Appears to meet published minimums" : assessment.status === "close" ? "Close to published minimums" : assessment.status === "unknown" ? "Not enough data" : "Published gaps remain";
              const chipClass = assessment.status === "appears_met" ? "status-eligible" : assessment.status === "close" ? "status-close" : assessment.status === "unknown" ? "status-unknown" : "status-alternative";
              return <article className="match-card" key={assessment.requirement.id}><span className={`status-chip ${chipClass}`}>{label}</span><h3>{assessment.requirement.programmeName}</h3><p>{assessment.requirement.institutionName} · {assessment.requirement.academicYear}</p><p>{assessment.requirementsNotMet[0] ?? assessment.requirementsMet[0] ?? "Check the official programme source for selection details."}</p><div className="match-score">{assessment.scoreResult.score ?? "—"}<small>{assessment.requirement.minimumScore !== null ? ` / ${assessment.requirement.minimumScore} threshold` : " score"}</small></div><a className="text-link" href={assessment.requirement.source.url} rel="noreferrer" target="_blank">Official programme source ↗</a></article>;
            })}
          </div>
          <p className="helper-text" style={{ marginTop: "1rem" }}>“Appears to meet” means the stored published minimums are met; it is not an admission offer. Ranking, capacity, selection bands and final results still apply.</p>
        </section>

        <section className="results-section">
          <div className="results-section-heading"><div><span className="section-number">TOP CAREER SIGNALS</span><h2>Work that may fit your pattern</h2></div><Link className="text-link no-print" href="/careers">Browse all careers →</Link></div>
          <div className="match-grid">{displayedCareers.map((match, index) => <article className="match-card" key={match.careerId}><span className="card-kicker">0{index + 1} · {formatLabel(match.career.category)}</span><h3>{match.career.name}</h3><p>{match.reasons[0] ?? match.career.summary}</p>{match.matchedSubjects.length ? <div className="card-meta">{match.matchedSubjects.slice(0, 2).map((subject) => <span className="meta-pill" key={subject}>{subject}</span>)}</div> : null}<div className="match-score">{match.overallMatchScore}<small> / 100 fit signal</small></div></article>)}</div>
        </section>

        <section className="results-section">
          <div className="results-section-heading"><div><span className="section-number">EXPLORATORY PATHWAY COMPARISON</span><h2>Alternative routes worth investigating</h2></div><span className="data-chip">Demonstration catalogue</span></div>
          <div className="match-grid">{displayedProgrammes.map((match) => { const institution = institutions.find((item) => item.id === match.programme.institutionId); return <article className="match-card" key={match.programmeId}><span className={`status-chip ${statusClass(match.eligibilityStatus)}`}>{statusLabel(match.eligibilityStatus)}</span><h3>{match.programme.name}</h3><p>{institution?.name ?? "Provider to confirm"} · {formatLabel(match.programme.route)}</p><p>{match.explanations[0] ?? "This pathway is ranked from your academic profile and preferences."}</p><div className="match-score">{match.overallMatchScore}<small> / 100 match</small></div></article>; })}</div>
        </section>

        <section className="results-section">
          <div className="results-section-heading"><div><span className="section-number">GAPS &amp; NEXT MOVES</span><h2>A practical action plan</h2></div></div>
          <ul className="action-list">{(actionItems.length ? actionItems : ["Confirm current programme requirements on each institution’s official website.", "Compare at least one university route with a TVET, diploma or occupational alternative."]).map((action) => <li key={action}>{action}</li>)}<li>Keep your latest results and application documents ready, then check official closing dates before applying.</li></ul>
        </section>

        <div className="detail-grid">
          <section className="results-section"><span className="section-number">FUNDING TO VERIFY</span><h2>Possible funding routes</h2>{funding.map((item) => <div key={item.id} style={{ paddingBlock: "0.8rem", borderBottom: "1px solid var(--line)" }}><strong>{item.name}</strong><p className="helper-text">{item.provider} · {formatLabel(item.listingStatus)}</p></div>)}</section>
          <section className="results-section"><span className="section-number">DATES TO VERIFY</span><h2>Example deadline records</h2>{deadlines.map((item) => <div key={item.id} style={{ paddingBlock: "0.8rem", borderBottom: "1px solid var(--line)" }}><strong>{item.title}</strong><p className="helper-text">Stored example only · {formatLabel(item.status)}</p></div>)}</section>
          <SaveMarks subjects={results.subjects} stage={examStage}/>
        </div>

        <section className="results-section"><span className="section-number">REPORT NOTES</span><h2>Method and disclaimer</h2><p>{results.aps.methodName}. {results.aps.calculationExplanation}</p><Link className="text-link no-print" href="/resources/methodology#general-aps">How the general estimate works</Link><p>{ADMISSION_GUIDANCE_NOTICE}</p><p className="helper-text">Generated for an anonymous learner on {results.generatedAt}. Data status: institution methods verified for their cited scope/year; exploratory catalogue records pending review.</p></section>

        <div className="results-actions no-print"><button className="button button-primary" onClick={() => window.print()} type="button">Print my report ↗</button><button className="button button-outline" onClick={onEdit} type="button">Edit my marks</button><button className="button button-ghost" onClick={onStartOver} type="button">Start over</button><Link className="button button-ghost" href="/programmes">Explore programmes</Link></div>
      </div>
    </section>
  );
}
