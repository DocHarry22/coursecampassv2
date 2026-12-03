"use client";

import { useEffect } from "react";

export function RecentlyViewedRecorder({ courseId }: { courseId: string }) {
  useEffect(() => {
    try {
      const key = "coursecompass:recently-viewed-courses";
      const stored = JSON.parse(window.localStorage.getItem(key) ?? "[]") as string[];
      window.localStorage.setItem(key, JSON.stringify([courseId, ...stored.filter((id) => id !== courseId)].slice(0, 12)));
    } catch { /* Device storage is optional. */ }
  }, [courseId]);
  return null;
}
