"use client";
import {learnerStorage} from "@/lib/access/storage";

import { useEffect } from "react";

export function RecentlyViewedRecorder({ courseId }: { courseId: string }) {
  useEffect(() => {
    try {
      const key = "coursecompass:recently-viewed-courses";
      const stored = JSON.parse(learnerStorage().getItem(key) ?? "[]") as string[];
      learnerStorage().setItem(key, JSON.stringify([courseId, ...stored.filter((id) => id !== courseId)].slice(0, 12)));
    } catch { /* Device storage is optional. */ }
  }, [courseId]);
  return null;
}
