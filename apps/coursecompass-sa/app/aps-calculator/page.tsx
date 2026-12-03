import type { Metadata } from "next";
import { CourseMatcher } from "../components/CourseMatcher";

export const metadata: Metadata = {
  title: "South African APS calculator and pathway check",
  description: "Compare source-linked South African institution score methods, see every included subject and identify programme-level gaps.",
};

export default function ApsCalculatorPage() {
  return <CourseMatcher mode="aps" />;
}
