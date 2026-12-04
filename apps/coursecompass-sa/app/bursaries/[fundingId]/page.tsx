import Link from "next/link";
import { notFound } from "next/navigation";
import { getFunding } from "@/lib/funding/server";
import { getPublishedOfferings } from "@/lib/catalogue/server";
import { FundingDetail } from "./FundingDetail";
export const dynamic="force-dynamic";
export default async function FundingPage({params}:{params:Promise<{fundingId:string}>}){let f;let courses;try{[f,courses]=await Promise.all([getFunding((await params).fundingId),getPublishedOfferings()]);}catch{return <section className="section-shell content-section"><h1>Funding details temporarily unavailable</h1><Link href="/bursaries">Return to funding</Link></section>;}if(!f)notFound();return <FundingDetail funding={f} courses={courses.map(c=>({id:c.programmeId,name:c.name,institutionId:c.institutionId,fieldId:c.studyField}))}/>;}
