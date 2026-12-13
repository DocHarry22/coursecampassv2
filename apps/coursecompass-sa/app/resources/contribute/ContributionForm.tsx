"use client";

import { useRef, useState, type FormEvent } from "react";
import { resourceCollections, resourceTypeSchema } from "@/lib/resources/catalogue";
import {
  contributionKinds, correctionFields, linkFormats, reportReasons,
  type Contribution, type ContributionFields, type ContributionKind,
} from "@/lib/resources/contribution-fields";
import { sendContributionCommand } from "../contribution-client";

const allowedTypes = resourceTypeSchema.options.filter((type) => type !== "Checklist" && type !== "Methodology");

export function ContributionForm({
  initialKind, initial, target,
}: {
  initialKind: ContributionKind;
  initial?: Contribution;
  target?: { id: string; title: string };
}) {
  const [kind, setKind] = useState(initialKind);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const draftId = useRef(initial?.id);
  const defaults: Partial<ContributionFields> = initial?.fields.kind === kind ? initial.fields : {};

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "save" ? "save" : "submit";
    const values = new FormData(form);
    setError("");
    if (!values.has("attested")) {
      setError("Confirm the pilot declaration to continue.");
      return;
    }
    values.delete("attested");
    draftId.current ??= crypto.randomUUID();
    setBusy(true);
    try {
      const saved: Contribution = await sendContributionCommand("/api/v1/me/resource-contributions", {
        action, id: draftId.current, revision: initial?.revision, attested: true,
        fields: { ...Object.fromEntries(values), kind },
      });
      window.location.assign(`/resources/contributions?id=${saved.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The contribution could not be saved.");
      setBusy(false);
    }
  }

  const needsTarget = kind === "correction" || kind === "report";
  const needsTitle = kind === "link" || kind === "request";

  return <form className="resource-contribution-form resource-detail-panel" onSubmit={save} aria-describedby="contribution-pilot">
    <label>Contribution type
      <select value={kind} onChange={(event) => setKind(event.target.value as ContributionKind)} disabled={Boolean(initial)}>
        {Object.entries(contributionKinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    <div className="resource-form-grid" key={kind}>
      {needsTarget ? (
        target && (!defaults.resourceId || defaults.resourceId === target.id)
          ? <label className="resource-form-wide">Resource
            <input value={target.title} readOnly />
            <input name="resourceId" type="hidden" value={target.id} />
          </label>
          : <label className="resource-form-wide">Resource ID
            <input required name="resourceId" maxLength={160} defaultValue={defaults.resourceId} placeholder="The last part of a CourseCompass resource URL" />
          </label>
      ) : null}
      {needsTitle ? <>
        <label className="resource-form-wide">Resource title<input required name="title" maxLength={180} defaultValue={defaults.title} /></label>
        <label>Collection<select name="collection" required defaultValue={defaults.collection ?? ""}>
          <option value="">Choose a collection</option>
          {Object.entries(resourceCollections).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select></label>
      </> : null}
      {kind === "link" ? <>
        <label>Resource type<select name="type" required defaultValue={defaults.type ?? ""}>
          <option value="">Choose a type</option>
          {allowedTypes.map((type) => <option key={type}>{type}</option>)}
        </select></label>
        <label>Publisher<input name="publisher" required maxLength={160} defaultValue={defaults.publisher} /></label>
        <label>Access format<select name="format" required defaultValue={defaults.format ?? ""}>
          <option value="">Choose a format</option>
          {Object.entries(linkFormats).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="resource-form-wide">Description
          <textarea name="summary" rows={3} minLength={12} maxLength={520} defaultValue={defaults.summary} required />
        </label>
        <label className="resource-form-wide">Public publisher link
          <input name="sourceUrl" type="url" inputMode="url" placeholder="https://" maxLength={1000} defaultValue={defaults.sourceUrl} required />
        </label>
        <details className="resource-form-wide resource-contribution-details" open={Boolean(defaults.year || defaults.level || defaults.subject || defaults.institution || defaults.session || defaults.language)}>
          <summary>Edition, subject and study details</summary>
          <div className="resource-form-grid">
            <label>Institution<input name="institution" maxLength={160} defaultValue={defaults.institution} /></label>
            <label>Grade or study level<input name="level" placeholder="e.g. Grade 12" maxLength={70} defaultValue={defaults.level} /></label>
            <label>Subject or module<input name="subject" maxLength={100} defaultValue={defaults.subject} /></label>
            <label>Edition or exam year<input name="year" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} placeholder="YYYY" defaultValue={defaults.year} /></label>
            <label>Exam sitting<input name="session" maxLength={80} defaultValue={defaults.session} /></label>
            <label>Language<input name="language" maxLength={100} defaultValue={defaults.language} /></label>
          </div>
        </details>
      </> : null}
      {kind === "correction" ? <>
        <label>Field to correct<select name="field" required defaultValue={defaults.field ?? ""}>
          <option value="">Choose a field</option>
          {Object.entries(correctionFields).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="resource-form-wide">Replacement value<textarea name="value" rows={2} required maxLength={1000} defaultValue={defaults.value} /></label>
        <label className="resource-form-wide">Public source that supports the change
          <input name="sourceUrl" type="url" inputMode="url" placeholder="https://" maxLength={1000} required defaultValue={defaults.sourceUrl} />
        </label>
      </> : null}
      {kind === "report" ? <label>Reason<select name="reason" required defaultValue={defaults.reason ?? ""}>
        <option value="">Choose a reason</option>
        {Object.entries(reportReasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label> : null}
      <label className="resource-form-wide">{kind === "report" ? "Describe the issue without sharing private information"
        : kind === "request" ? "What should the library look for?" : "Notes for the reviewer (optional)"}
        <textarea name="message" rows={3} maxLength={1200} minLength={kind === "report" || kind === "request" ? 12 : undefined}
          required={kind === "report" || kind === "request"} defaultValue={defaults.message} />
      </label>
    </div>
    <label className="resource-attestation"><input type="checkbox" name="attested" required />
      <span>I am 18 or older. I’m sharing public links or descriptions and have excluded personal information, restricted material and active assessments.</span>
    </label>
    {error ? <p className="resource-form-error" role="alert">{error}</p> : null}
    <div className="resource-actions">
      <button className="button button-primary" type="submit" value="submit" disabled={busy}>{busy ? "Saving…" : "Submit for review"}</button>
      <button className="button button-secondary" type="submit" value="save" formNoValidate disabled={busy}>Save draft</button>
    </div>
  </form>;
}
