import type { Metadata } from "next";
import { CourseMatcher } from "../components/CourseMatcher";

export const metadata: Metadata = { alternates: { canonical: "/career-matcher" },
  title: "Career and study pathway matcher",
  description: "Match South African school subjects, marks and interests to transparent engineering, science, mining, computing, TVET and artisan pathway examples.",
};

export default function CareerMatcherPage() {
  return <CourseMatcher />;
}
