"use client";

import { useState } from "react";
import Link from "next/link";
import { sendContributionCommand } from "@/app/resources/contribution-client";
import type { sourceHealth, stateNames } from "@/lib/resources/health";
import type { reviewIntake } from "@/lib/resources/intake";

const path = "/api/admin/resource-library";
type Intake = Awaited<ReturnType<typeof reviewIntake>>;
type Source = Awaited<ReturnType<typeof sourceHealth>>[number];

export function BatchIntake({ hosts }: { hosts: string[] }) {
  const [value, setValue] = useState("");
  const [preview, setPreview] = useState<Intake | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = preview?.items.filter((item) => item.result === "Ready").length ?? 0;
  async function run(stage: boolean) {
    setBusy(true);
    setError("");
    try {
      const rows = JSON.parse(value);
      if (!Array.isArray(rows) || rows.length < 1 || rows.length > 25) throw new Error("Enter an array of 1 to 25 links.");
      const result = await sendContributionCommand(path, stage ? { action: "stage", rows, preview: preview?.preview } : { action: "preview", rows });
      setPreview(result);
    } catch (error) {
      setError(error instanceof SyntaxError ? "Check the JSON syntax before previewing." : (error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <div className="resource-contribution-form">
    <details><summary>Format and registered publishers</summary>
      <p>Required fields are title, summary, publisher, collection, type, format and sourceUrl. Add level, year, subject, language, institution and session when applicable. Paste a JSON array using the example below. The example is already listed, so a preview will skip it.</p>
      <pre>{JSON.stringify([{
        title: "University of Limpopo · 2027 undergraduate prospectus", collection: "prospectuses", type: "Prospectus",
        format: "publisher-page", publisher: "University of Limpopo", institution: "University of Limpopo", year: "2027",
        summary: "Find the undergraduate prospectus for 2027.", sourceUrl: "https://www.ul.ac.za/admissions/undergraduate-studies/",
      }], null, 2)}</pre>
      <p>Use publisher-page, publisher-pdf or institution for format. The source URL must match a registered domain.</p>
      <p>{hosts.join(" · ")}</p>
    </details>
    <label>Publisher links (JSON)
      <textarea rows={6} value={value} spellCheck={false} disabled={busy} onChange={(event) => {
        setValue(event.target.value);
        setPreview(null);
        setError("");
      }}/>
    </label>
    <div className="resource-actions">
      <button type="button" className="button button-secondary" disabled={busy || !value.trim()} onClick={() => void run(false)}>Preview batch</button>
      {ready ? <button type="button" className="button button-primary" disabled={busy} onClick={() => void run(true)}>Stage {ready} for review</button> : null}
    </div>
    {error ? <p role="alert">{error}</p> : null}
    <div role="status">{busy ? "Processing batch…" : preview ? `${ready} ready · ${preview.items.filter((item) => item.id).length} staged · ${preview.items.filter((item) => !item.id && item.result !== "Ready").length} skipped` : ""}</div>
    {preview ? <ol className="library-rows">{preview.items.map((item) => <li key={item.index}>
      <strong>{item.index}. {item.title || "Untitled"} · {item.result}</strong>
      {item.detail ? <span>{item.publisher} · {item.detail}</span> : null}
      {item.url ? <span>{item.url}</span> : null}
      {item.id ? <Link href={`/admin/resource-contributions?id=${item.id}`} prefetch={false}>Review staged item</Link> : null}
    </li>)}</ol> : null}
  </div>;
}

export function HealthList({ health, labels }: { health: Source[]; labels: typeof stateNames }) {
  const [list, setList] = useState(health);
  const [filter, setFilter] = useState("all");
  const [term, setTerm] = useState("");
  const [limit, setLimit] = useState(10);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const matches = list.filter((entry) =>
    (filter === "all" || (filter === "due" && entry.overdue) || (filter === "issues" && entry.needsReview)
      || filter === entry.status) && (entry.label + " " + entry.host).toLowerCase().includes(term.trim().toLowerCase()));
  const next: Source[] = [];
  for (const entry of matches) {
    if (next.length === 4) break;
    if (entry.automatic && (entry.overdue || entry.status === "untested") && !next.some((item) => item.host === entry.host)) next.push(entry);
  }

  async function update(entries: Source[], note?: string) {
    setBusy(true);
    setMessage(note ? "Recording review…" : "Contacting publishers…");
    try {
      const checked = await Promise.allSettled(entries.map(({ url, id, automatic }) =>
        sendContributionCommand(path, !note ? { action: "check", url }
          : automatic ? { action: "accept", id, note } : { action: "manual", url, id, note })));
      const response = await fetch(path, { cache: "no-store" });
      const report = await response.json();
      if (!response.ok || !report.ok) throw new Error("Refresh this page to see the latest checks.");
      setList(report.data.health);
      setMessage(checked.map((result, index) => result.status === "fulfilled"
        ? entries[index].host + " · " + (note ? "Review recorded" : labels[result.value.status as keyof typeof labels])
        : result.reason.message).join(" · "));
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="library-tools resource-contribution-form">
      <label>Title or publisher<input type="search" value={term} onChange={(event) => { setTerm(event.target.value); setLimit(10); }}/></label>
      <label>Check status<select value={filter} onChange={(event) => { setFilter(event.target.value); setLimit(10); }}>
        <option value="all">All sources ({list.length})</option>
        <option value="issues">Needs review ({list.filter((entry) => entry.needsReview).length})</option>
        <option value="due">Due now ({list.filter((entry) => entry.overdue).length})</option>
        {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <button type="button" disabled={busy || !next.length} className="button button-primary" onClick={() => void update(next)}>
        {next.length ? "Check next " + next.length : "No checks due"}
      </button>
    </div>
    <p role="status">{message || `${matches.length} matching source links`}</p>
    <ul className="library-rows">{matches.slice(0, limit).map((entry) =>
      <li key={entry.url}>
        <div className="resource-contribution-heading">
          <strong><a href={entry.url} target="_blank" rel="noreferrer">{entry.label}</a></strong>
          <span className="resource-contribution-status">{labels[entry.status]} {entry.code ?? ""}</span>
        </div>
        <span>{entry.host} · {entry.owner} · {entry.days} day interval</span>
        <span>Editorial check {entry.checkedOn} · {entry.lastCheck ? "Last attempt " + entry.lastCheck.slice(0, 10) : "No automated sample"} · Due {entry.due.slice(0, 10)}</span>
        <div className="resource-actions">
          {entry.automatic && (entry.overdue || entry.status === "untested") ?
            <button type="button" className="button button-secondary" disabled={busy} onClick={() => void update([entry])}>Check link</button> : null}
          <Link href={`/resources/${entry.resourceId}`} prefetch={false}>View entry</Link>
          <Link href={`/resources/contribute?kind=correction&resource=${entry.resourceId}`} prefetch={false}>Suggest correction</Link>
        </div>
        {entry.status === "changed" || (!entry.automatic && (!entry.lastCheck || entry.overdue)) ? <form className="resource-contribution-form" onSubmit={(event) => {
          event.preventDefault();
          const note = String(new FormData(event.currentTarget).get("note")).trim();
          if (note.length < 12) return setMessage("Add at least 12 characters of evidence.");
          void update([entry], note);
        }}>
          <label>Evidence that the listing is still accurate<input required name="note" minLength={12} maxLength={500}/></label>
          <button className="button button-secondary" disabled={busy} type="submit">{entry.automatic ? "Accept new sample" : "Record manual check"}</button>
        </form> : null}
      </li>)}</ul>
    {matches.length > limit ? <button type="button" className="button button-secondary" onClick={() => setLimit(limit + 10)}>Show more links</button> : null}
  </>;
}
