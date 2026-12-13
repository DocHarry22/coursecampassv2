"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchCatalogue } from "@/lib/catalogue/client";
import { assessOffering, feeLabel, type CatalogueOffering } from "@/lib/catalogue/model";
import type { SubjectMark } from "@/lib/coursecompass";

function Result({ offering, subjects, system, bachelors }: { offering: CatalogueOffering; subjects: SubjectMark[]; system: string; bachelors: string }) {
  const result = assessOffering(offering, subjects, { qualificationSystem: system || undefined, bachelorsEntry: bachelors === "" ? undefined : bachelors === "yes" });
  return <article className="resource-card catalogue-assessment"><span className="data-chip">{result.status === "minimums_appear_met" ? "Recorded minimums appear met" : result.status === "minimums_not_met" ? "Recorded minimum gaps" : "More information needed"}</span><h3><Link href={`/courses/${offering.id}`}>{offering.name}</Link></h3><p>{offering.institutionName} · {offering.campus} · {offering.intakeYear}</p><p><strong>{result.scoreName}: {result.score ?? "Incomplete"}</strong></p><p className="helper-text">{result.calculationExplanation}</p><ul>{result.explanations.map((text) => <li key={text}>{text}</li>)}</ul><details><summary>APS method and source notes</summary><ul>{result.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></details><p>{feeLabel(offering)}</p><p className="helper-text">Applications {offering.application.status} when checked {offering.application.checkedOn}. {result.notice}</p></article>;
}
export function CatalogueMatches({ subjects }: { subjects: SubjectMark[] }) {
  const [offerings, setOfferings] = useState<CatalogueOffering[]>([]), [error, setError] = useState("");
  const [system, setSystem] = useState("NSC"), [bachelors, setBachelors] = useState("");
  useEffect(() => { const controller = new AbortController(); fetchCatalogue(controller.signal).then(setOfferings).catch((e) => { if (e.name !== "AbortError") setError("Published programme comparisons could not be loaded. Please try again."); }); return () => controller.abort(); }, []);
  return <section className="results-section"><h2>Compare with the published programme catalogue</h2><p>This uses the same records as course search. Marks stay in this page; this comparison runs on your device.</p><ContextFields system={system} setSystem={setSystem} bachelors={bachelors} setBachelors={setBachelors} />{error ? <p role="alert">{error}</p> : !offerings.length ? <p role="status">Loading published offerings…</p> : <div className="resource-grid">{offerings.map((offering) => <Result key={offering.id} offering={offering} subjects={subjects} system={system} bachelors={bachelors} />)}</div>}</section>;
}
function ContextFields({ system, setSystem, bachelors, setBachelors }: { system: string; setSystem: (v: string) => void; bachelors: string; setBachelors: (v: string) => void }) {
  return <div className="catalogue-form-grid"><label>School qualification<select value={system} onChange={(e) => setSystem(e.target.value)}><option value="NSC">NSC</option><option value="IEB">IEB</option><option value="other">Other / assessment needed</option></select></label><label>Certificate grants admission to bachelor’s studies<select value={bachelors} onChange={(e) => setBachelors(e.target.value)}><option value="">Not confirmed</option><option value="yes">Yes</option><option value="no">No</option></select></label></div>;
}
