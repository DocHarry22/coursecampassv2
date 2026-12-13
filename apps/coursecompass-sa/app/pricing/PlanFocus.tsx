"use client";
import {useEffect} from "react";
import {bindPlanLinks} from "@/lib/access/fragments";
export function PlanFocus() {
  useEffect(() => bindPlanLinks(window, document), []);
  return null;
}
