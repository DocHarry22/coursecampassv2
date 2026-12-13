import { FeatureSection } from "@/app/components/access/FeatureSection";
import type { Metadata } from "next";
import Link from "next/link";
import { CourseMatcher } from "../components/CourseMatcher";

export const metadata: Metadata = { alternates: { canonical: "/aps-calculator" },
  title: "South African APS calculator and pathway check",
  description: "Compare source-linked South African institution score methods, see every included subject and identify programme-level gaps.",
};

export default function ApsCalculatorPage() {
  return <>
    <div className="section-shell"><Link className="text-link" href="/resources/methodology#admission-scores">How APS is calculated</Link></div>
    <CourseMatcher mode="aps" /><FeatureSection id="subject_scenarios"/>
  </>;
}
