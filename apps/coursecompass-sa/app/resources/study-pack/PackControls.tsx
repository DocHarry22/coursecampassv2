"use client";

import Link from "next/link";
import { useState } from "react";
import { Bookmark, ChevronDown, Printer } from "lucide-react";
import type { Selection, StudyPack } from "@/lib/resources/packs";

const labels = { grade: "Grade", subject: "Subject", paper: "Paper", language: "Language", session: "Session" };
const fields = Object.keys(labels) as (keyof Selection)[];

export function PackPicker({ choices, initial }: { choices: Selection[]; initial: Selection }) {
  const [current, setCurrent] = useState(initial);
  function candidates(i: number) {
    return choices.filter(item => fields.slice(0, i).every(k => item[k] === current[k]));
  }
  function update(index: number, value: string) {
    let valid = candidates(index).filter(item => item[fields[index]] === value);
    for (const key of fields.slice(index + 1)) {
      const keep = valid.filter(item => item[key] === current[key]);
      if (keep.length) valid = keep;
    }
    setCurrent(valid[0]);
  }
  return <form className="pack-picker" method="get" action="/resources/study-pack#pack" aria-label="Choose a paper">
    {fields.map((key, index) => <label key={key}>{labels[key]}
      <span><select name={key} value={current[key]} onChange={event => update(index, event.target.value)}>
        {[...new Set(candidates(index).map(item => item[key]))].sort().map(value =>
          <option key={value} value={value}>{key === "paper" ? "Paper " + value : value}</option>)}
      </select><ChevronDown size={17} aria-hidden="true" /></span>
    </label>)}
    <button className="button button-primary" type="submit">Build pack</button>
  </form>;
}

type ChecklistProps = {
  id: string; language: string; steps: StudyPack["steps"]; initial?: string[];
  signIn: string; mode: "owner" | "guest" | "preview" | "offline" | "restricted";
};

export function PackChecklist({ id, language, steps, initial, signIn, mode }: ChecklistProps) {
  const [done, mark] = useState(steps.filter(s => initial?.includes(s.id)).map(s => s.id));
  const [status, setStatus] = useState<"ready" | "changed" | "busy" | "saved" | "error" | "expired">("ready");
  async function save() {
    setStatus("busy");
    try {
      const response = await fetch("/api/v1/me/resource-bookmarks/" + encodeURIComponent(id), {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, completed: done }),
      });
      if (response.status === 401) return setStatus("expired");
      if (!response.ok || !(await response.json()).data?.saved) throw new Error("Save failed");
      setStatus("saved");
    } catch { setStatus("error"); }
  }
  return <aside className="resource-detail-panel pack-check" aria-labelledby="pack-check-heading">
    <h2 id="pack-check-heading">My checklist</h2>
    <p aria-live="polite">{done.length} of {steps.length} complete</p>
    <progress value={done.length} max={steps.length} aria-label="Study progress" />
    {steps.map(step => <label key={step.id}>
      <input type="checkbox" checked={done.includes(step.id)} disabled={status === "busy"}
        onChange={e => {
          mark(e.target.checked ? [...done, step.id] : done.filter(s => s !== step.id));
          setStatus("changed");
        }} />
      {step.label}
    </label>)}
    <div className="pack-tools">
      {mode === "preview" ? <p>Read-only preview. Ticks stay on this page.</p>
        : mode === "restricted" ? <p>Account saves are unavailable. You can still print the pack.</p>
        : mode === "offline" ? <p>Could not load progress. <button type="button" onClick={() => window.location.reload()}>Reload to retry</button></p>
        : mode === "guest" || status === "expired" ? <>
          <p>Ticks last until you leave this page. Sign in before starting to save them.</p>
          <a className="button button-primary" href={signIn} target="_top">Sign in to save</a>
        </> : <>
          <button className="button button-primary" type="button" disabled={status === "busy"} onClick={save}>
            <Bookmark size={17} aria-hidden="true" />{status === "busy" ? "Saving…" : status === "error" ? "Retry save" : "Save progress"}
          </button>
          <p role="status">{status === "error" ? "Could not save. Your ticks are still here."
            : status === "saved" ? "Saved to your account." : status === "changed" ? "Unsaved changes."
            : initial ? "Saved progress restored." : "Save to resume on another device."}</p>
          <Link prefetch={false} className="data-guide-link" href="/resources/saved">Saved resources</Link>
        </>}
      <button className="button button-secondary" type="button" onClick={() => window.print()}>
        <Printer size={17} aria-hidden="true" />Print pack
      </button>
    </div>
  </aside>;
}
