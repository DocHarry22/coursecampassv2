"use client";

import { useState, type FormEvent } from "react";
import { reportReasons, type EditorAction } from "@/lib/resources/contribution-fields";
import { sendContributionCommand } from "@/app/resources/contribution-client";

const actions: Record<EditorAction, string> = {
  start: "Start review",
  request_changes: "Request changes",
  publish: "Approve and publish",
  decline: "Decline",
  resolve: "Resolve privately",
  withdraw_link: "Withdraw publication",
  restore: "Restore publication",
  hide_resource: "Take down resource",
  restore_resource: "Reinstate resource",
};

export function ReviewDecisionForm({ id, revision, permitted, kind, reason, imported, documentCopy }: {
  id: string;
  revision: number;
  permitted: EditorAction[];
  kind: string;
  reason?: string;
  imported?: boolean;
  documentCopy?: boolean;
}) {
  const [action, setAction] = useState<EditorAction>(permitted[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const publishing = action === "publish" || action === "restore" || action === "restore_resource";
  const takedown = action === "withdraw_link" || action === "hide_resource";

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await sendContributionCommand("/api/admin/resource-contributions", {
        id, revision, action,
        feedback: values.get("feedback") ?? undefined,
        evidence: values.get("evidence") ?? undefined,
        reason: values.get("reason") ?? undefined,
        sourceVerified: values.has("sourceVerified"),
        pagesVerified: values.has("pagesVerified"),
        safetyVerified: values.has("safetyVerified"),
        addsValue: values.has("addsValue"),
      });
      window.location.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The decision could not be saved.");
      setBusy(false);
    }
  }

  return <form className="resource-contribution-form" onSubmit={review}>
    <label>Review action<select value={action} onChange={(event) => setAction(event.target.value as EditorAction)}>
      {permitted.map((value) => <option key={value} value={value}>{actions[value]}</option>)}
    </select></label>
    {action === "start" ? null : <label>Contributor feedback
      <textarea name="feedback" rows={2} minLength={4} maxLength={1200} required />
    </label>}
    {publishing || takedown ? <label>Editorial evidence
      <textarea name="evidence" rows={3} minLength={12} maxLength={1200} required
        placeholder="Record the source, checks and findings without including personal details." />
    </label> : null}
    {takedown ? <label>Verified reason<select name="reason" defaultValue="" required>
      <option value="">Select a reason</option>
      {Object.entries(reportReasons).map(([value, label]) =>
        <option key={value} value={value}>{label}{reason === value ? " · Reported" : ""}</option>)}
    </select></label> : null}
    {publishing ? <>
      {documentCopy ? <label className="resource-attestation"><input name="pagesVerified" type="checkbox" required /><span>I inspected every page and confirmed the material is readable, permitted and free of personal information.</span></label> : null}
      <label className="resource-attestation"><input name="sourceVerified" type="checkbox" required /><span>I checked the publisher, access method, document format, scope and edition.</span></label>
      <label className="resource-attestation"><input name="safetyVerified" type="checkbox" required /><span>I checked sharing rights, privacy, assessment integrity and duplicates.</span></label>
    </> : null}
    {action === "publish" && !imported ? <label className="resource-attestation"><input name="addsValue" type="checkbox" />
      <span>{kind === "link" ? "Fills a verified library gap" : "Makes a material correction"}</span>
    </label> : null}
    {error ? <p className="resource-form-error" role="alert">{error}</p> : null}
    <button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : actions[action]}</button>
  </form>;
}
