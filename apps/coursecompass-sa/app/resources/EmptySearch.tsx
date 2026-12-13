"use client";

import { useEffect, useRef } from "react";

export function EmptySearch({ topic }: { topic: string }) {
  const last = useRef("");
  useEffect(() => {
    if (last.current === topic) return;
    last.current = topic;
    void fetch("/api/v1/resources/demand", {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "omit", referrerPolicy: "no-referrer", body: JSON.stringify({ topic }),
    }).catch(() => {});
  }, [topic]);
  return null;
}
