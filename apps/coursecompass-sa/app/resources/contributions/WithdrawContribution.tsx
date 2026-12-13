"use client";

import { useState } from "react";
import { sendContributionCommand } from "../contribution-client";

export function WithdrawContribution({ id, revision, live }: { id: string; revision: number; live: boolean }) {
  const [confirmation, setConfirmation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function withdraw() {
    setBusy(true);
    setError("");
    try {
      await sendContributionCommand("/api/v1/me/resource-contributions", { action: "withdraw", id, revision });
      window.location.reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The contribution could not be withdrawn.");
      setBusy(false);
    }
  }

  if (!confirmation) return <button type="button" className="button button-secondary" onClick={() => setConfirmation(true)}>Withdraw</button>;
  return <div className="resource-confirmation">
    <p>{live ? "Withdrawing removes your publication or correction from the resource library." : "Withdrawing closes this contribution."}</p>
    <div className="resource-actions">
      <button type="button" className="button button-primary" disabled={busy} onClick={() => void withdraw()}>{busy ? "Withdrawing…" : "Confirm withdrawal"}</button>
      <button type="button" className="button button-secondary" disabled={busy} onClick={() => setConfirmation(false)}>Cancel</button>
    </div>
    {error ? <p role="alert" className="resource-form-error">{error}</p> : null}
  </div>;
}
