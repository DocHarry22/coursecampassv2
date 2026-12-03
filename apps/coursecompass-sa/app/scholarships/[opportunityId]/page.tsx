import { redirect } from "next/navigation";
export default async function ScholarshipDetailPage({ params }: { params: Promise<{ opportunityId: string }> }) { const { opportunityId } = await params; redirect(opportunityId.includes("engineering") ? "/bursaries/engineering" : "/bursaries"); }
