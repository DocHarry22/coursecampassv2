import {availableViews} from "@/lib/funding/budget-server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFunding } from "@/lib/funding/server";
import { getPublishedOfferings } from "@/lib/catalogue/server";
import { getPublishedResources } from "@/lib/resources/published";
import { relatedGuides } from "@/lib/resources/packs";
import { FundingDetail } from "./FundingDetail";

export const dynamic = "force-dynamic";

export default async function FundingPage({ params }: { params: Promise<{ fundingId: string }> }) {
  let funding;
  let courses;
  try {
    [funding, courses] = await Promise.all([getFunding((await params).fundingId), getPublishedOfferings()]);
  } catch {
    return <section className="section-shell content-section"><h1>Funding details temporarily unavailable</h1><Link href="/bursaries">Return to funding</Link></section>;
  }
  if (!funding) notFound();

  // A target year alone is not evidence of the funding cycle.
  const institutions = courses.filter(o => funding.institutionIds.includes(o.institutionId)
    && o.intakeYear === funding.fundingYear).map(o => o.institutionName);
  const provider = funding.provider === "NSFAS" ? "National Student Financial Aid Scheme" : funding.provider;
  const related = relatedGuides(await getPublishedResources().catch(() => []), funding.fundingYear, institutions, provider);

  return <FundingDetail views={await availableViews()} funding={funding}
    courses={courses.map((course) => ({ id: course.programmeId, name: course.name, institutionId: course.institutionId, fieldId: course.studyField }))}
    related={related} />;
}
