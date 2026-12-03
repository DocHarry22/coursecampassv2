"use client";

import { useCallback, useEffect, useState } from "react";

interface Envelope<T> { ok: boolean; data?: T; error?: { message?: string } }
const responseCache = new Map<string, { expiresAt: number; value: unknown }>();

export async function adminFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "content-type": "application/json", ...init?.headers } });
  const body = await response.json() as Envelope<T>;
  if (!response.ok || !body.ok || body.data === undefined) throw new Error(body.error?.message ?? "The administrator request failed.");
  return body.data;
}

export function useAdminData<T>(url: string | null, cacheMs = 20_000) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => { if (url) responseCache.delete(url); setRevision((value) => value + 1); }, [url]);

  useEffect(() => {
    if (!url) return;
    const cached = responseCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      const timer = window.setTimeout(() => { setData(cached.value as T); setLoading(false); setError(""); }, 0);
      return () => window.clearTimeout(timer);
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      void adminFetch<T>(url, { signal: controller.signal }).then((value) => {
        responseCache.set(url, { expiresAt: Date.now() + cacheMs, value });
        setData(value); setError("");
      }).catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError instanceof Error ? requestError.message : "The data could not be loaded.");
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [url, cacheMs, revision]);
  return { data, loading, error, reload };
}

export function useDebouncedValue<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => { const timer = window.setTimeout(() => setDebounced(value), delay); return () => window.clearTimeout(timer); }, [value, delay]);
  return debounced;
}

