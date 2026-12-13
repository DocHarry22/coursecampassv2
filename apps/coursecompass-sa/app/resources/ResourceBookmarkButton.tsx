"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck } from "lucide-react";

export function ResourceBookmarkButton({ resourceId, initialSaved, hasPack }: { resourceId: string; initialSaved?: boolean; hasPack?: boolean }) {
  const router = useRouter();
  const url = `/api/v1/me/resource-bookmarks/${encodeURIComponent(resourceId)}`;
  const [saved, setSaved] = useState<boolean | null>(initialSaved ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (initialSaved !== undefined) return;
    const controller = new AbortController();
    void fetch(url, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error("Bookmark unavailable");
      const result = await response.json();
      if (typeof result.data?.saved !== "boolean") throw new Error("Invalid bookmark state");
      if (!controller.signal.aborted) setSaved(result.data.saved);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Could not load your saved status.");
    });
    return () => controller.abort();
  }, [url, initialSaved, attempt]);

  async function toggle() {
    if (saved === null || busy) return;
    if (saved && hasPack && !window.confirm("Remove this resource and any saved pack progress in all languages?")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(url, { method: saved ? "DELETE" : "PUT" });
      if (!response.ok) throw new Error("Bookmark unavailable");
      setSaved(!saved);
      if (initialSaved && saved) router.refresh();
    } catch {
      setError("Could not update your saved resources. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const Icon = saved ? BookmarkCheck : Bookmark;

  return <div className="resource-bookmark">
    {saved === null && error ? (
      <button className="button button-secondary" type="button" onClick={() => { setError(""); setAttempt((count) => count + 1); }}>Retry saved status</button>
    ) : (
      <button className="button button-secondary" type="button" disabled={busy || saved === null} onClick={toggle}>
        <Icon size={18} aria-hidden="true" />
        {busy ? "Updating…" : saved === null ? "Checking saved status…" : saved ? "Remove saved resource" : "Save resource"}
      </button>
    )}
    {error ? <span role="status">{error}</span> : null}
  </div>;
}
