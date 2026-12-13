"use client";
import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AlertCircle, Bookmark, Check, ClipboardList, LoaderCircle } from "lucide-react";
import type { CatalogueOffering } from "@/lib/catalogue/model";
type ActionState = { saved: boolean; tracked: boolean; loading: boolean; busy: "save" | "track" | null; signedIn: boolean; message: string; error: boolean; signInHref: string; act: (track: boolean) => Promise<void> };
const ActionsContext = createContext<ActionState | null>(null);
export function CourseActionProvider({ offering, children }: { offering: CatalogueOffering; children: React.ReactNode }) {
  const [saved, setSaved] = useState(false), [tracked, setTracked] = useState(false);
  const [loading, setLoading] = useState(true), [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState<ActionState["busy"]>(null), [message, setMessage] = useState(""), [error, setError] = useState(false);
  const inFlight = useRef(false);
  const signInHref = `/signin-with-chatgpt?return_to=${encodeURIComponent(`/courses/${offering.id}`)}`;
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/me", { signal: controller.signal, cache: "no-store", headers: { Accept: "application/json" } }).then(async response => {
      if (response.status === 401) { setSignedIn(false); return; }
      const body = await response.json();
      if (!response.ok || !body.ok) throw new Error("unavailable");
      setSignedIn(true);
      setSaved(body.data.favourites.some((item: { itemType: string; itemId: string }) => item.itemType === "programme" && item.itemId === offering.id));
      setTracked(body.data.applications.some((item: { programmeId: string }) => item.programmeId === offering.id));
    }).catch(e => { if (e.name !== "AbortError") { setError(true); setMessage("Saved choices could not be checked. You can try saving again."); } }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [offering.id]);
  async function act(track: boolean) {
    if (inFlight.current || loading || (track ? tracked : saved)) return;
    inFlight.current = true; setBusy(track ? "track" : "save"); setMessage(""); setError(false);
    try {
      const response = await fetch(track ? "/api/v1/me/applications" : "/api/v1/me/favourites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(track ? { programmeId: offering.id, institutionId: offering.institutionId, status: "considering" } : { itemType: "programme", itemId: offering.id }) });
      const body = await response.json();
      if (response.status === 401) { setSignedIn(false); setError(true); setMessage("Sign in with ChatGPT to save and track this programme."); return; }
      const exists = response.status === 409 && body.error?.code === (track ? "APPLICATION_EXISTS" : "ALREADY_SAVED");
      if ((!response.ok || !body.ok) && !exists) throw new Error(body.error?.message ?? "Could not save this choice. Please try again.");
      setSignedIn(true); if (track) setTracked(true); else setSaved(true);
      setMessage(track ? "In your planning tracker. No application was submitted to the institution." : "Saved to your account.");
    } catch (e) { setError(true); setMessage(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "Could not save this choice. Please try again."); }
    finally { inFlight.current = false; setBusy(null); }
  }
  return <ActionsContext.Provider value={{ saved, tracked, loading, busy, signedIn, message, error, signInHref, act }}>{children}</ActionsContext.Provider>;
}
export function CourseActions({ compact = false }: { compact?: boolean }) {
  const state = useContext(ActionsContext); if (!state) return null;
  const { saved, tracked, loading, busy, signedIn, message, error, signInHref, act } = state;
  return <div className={compact ? "cc-course-save-compact" : "cc-course-actions"}>
    <button className="button button-secondary" type="button" disabled={loading || Boolean(busy) || saved} onClick={() => act(false)} aria-label={saved ? "Programme saved" : "Save programme"}>{busy === "save" || loading ? <LoaderCircle size={17} className="cc-course-spinner" aria-hidden="true" /> : saved ? <Check size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}{busy === "save" ? "Saving…" : saved ? "Saved" : compact ? "Save" : "Save programme"}</button>
    {!compact ? <><button className="button button-secondary" type="button" disabled={loading || Boolean(busy) || tracked} onClick={() => act(true)}>{busy === "track" ? <LoaderCircle size={17} className="cc-course-spinner" aria-hidden="true" /> : tracked ? <Check size={17} aria-hidden="true" /> : <ClipboardList size={17} aria-hidden="true" />}{busy === "track" ? "Adding…" : tracked ? "In my tracker" : "Add to my tracker"}</button>
      {loading ? <p role="status">Checking saved choices…</p> : signedIn ? <Link className="cc-course-inline-link" href="/dashboard">View my saved choices</Link> : <a className="cc-course-inline-link" href={signInHref} target="_top">Sign in to save and track</a>}
      {message ? <p className={`cc-course-action-message ${error ? "is-error" : "is-success"}`} role={error ? "alert" : "status"}>{error ? <AlertCircle size={17} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}<span>{message}</span></p> : null}</> : null}
  </div>;
}
