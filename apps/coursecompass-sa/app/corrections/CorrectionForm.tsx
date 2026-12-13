"use client";

import { useState } from "react";

interface Envelope {
  ok: boolean;
  data?: { id: string };
  error?: { message?: string };
}

export function CorrectionForm({deadline}:{deadline?:{id:string;source:string}}) {
  const [recordType, setRecordType] = useState(deadline?"deadline":"aps_rule");
  const [recordId, setRecordId] = useState(deadline?.id ?? "");
  const [message, setMessage] = useState("");
  const [sourceUrl, setSourceUrl] = useState(deadline?.source ?? "");
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("submitting");
    setError("");
    try {
      const response = await fetch("/api/v1/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordType, recordId, message, sourceUrl }),
      });
      const envelope = await response.json() as Envelope;
      if (!response.ok || !envelope.ok) throw new Error(envelope.error?.message ?? "The correction could not be submitted.");
      setStatus("success");
      setRecordId("");
      setMessage("");
      setSourceUrl("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The correction could not be submitted.");
      setStatus("idle");
    }
  }

  return (
    <form className="dashboard-panel" onSubmit={submit}>
      {status === "success" ? <div className="success-message" role="status">Thank you. The correction is now in the protected editorial review queue.</div> : null}
      {error ? <div className="error-summary" role="alert">{error}</div> : null}
      <div className="field-grid">
        <div className="field">
          <label htmlFor="correction-type">What needs correction?</label>
          <select id="correction-type" onChange={(event) => setRecordType(event.target.value)} value={recordType}>
            <option value="aps_rule">APS or admission rule</option>
            <option value="institution">Institution</option>
            <option value="programme">Programme</option>
            <option value="career">Career</option>
            <option value="bursary">Bursary</option>
            <option value="learnership">Learnership</option>
            <option value="deadline">Deadline</option>
            <option value="guide">Guide</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="correction-record">Record or page</label>
          <input id="correction-record" maxLength={160} onChange={(event) => setRecordId(event.target.value)} placeholder="e.g. Wits APS 2027" required value={recordId} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="correction-message">What should be checked?</label>
        <textarea id="correction-message" maxLength={3000} minLength={20} onChange={(event) => setMessage(event.target.value)} placeholder="Explain what appears wrong and what the official information says." required rows={7} value={message} />
      </div>
      <div className="field">
        <label htmlFor="correction-source">Supporting official source (optional)</label>
        <input id="correction-source" onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://institution.ac.za/..." type="url" value={sourceUrl} />
      </div>
      <button className="button button-primary" disabled={status === "submitting"} type="submit">{status === "submitting" ? "Submitting…" : "Submit for editorial review"}</button>
      <p className="helper-text">The report is linked to your signed-in email so editors can review abuse and follow up. Do not include identity numbers, learner marks or other sensitive personal information.</p>
    </form>
  );
}
