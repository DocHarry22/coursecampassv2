import type { Metadata } from "next";
import Link from "next/link";
import { getFundingRecords } from "@/lib/funding/server";
import { getPublishedOfferings } from "@/lib/catalogue/server";
import { FundingDirectory } from "./FundingDirectory";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Bursaries, scholarships and student funding",description:"Find source-linked South African funding, compare costs covered and track funding applications.",alternates:{canonical:"/bursaries"}};
export default async function BursariesPage(){
  try { const [rows,courses]=await Promise.all([getFundingRecords(),getPublishedOfferings()]);return <FundingDirectory initialRows={rows} courses={courses.map(c=>({id:c.programmeId,name:c.name,institutionId:c.institutionId,fieldId:c.studyField}))}/>; }
  catch { return <section className="section-shell content-section"><h1>Funding directory temporarily unavailable</h1><p>We could not load the published funding records. Please try again shortly.</p><Link className="button button-primary" href="/bursaries">Try again</Link></section>; }
}
