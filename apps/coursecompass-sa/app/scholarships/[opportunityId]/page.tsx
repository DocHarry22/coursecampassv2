import { redirect } from "next/navigation";
export default async function ScholarshipDetailPage({ params }: { params: Promise<{ opportunityId: string }> }) { const { opportunityId } = await params; redirect(opportunityId.startsWith("cc-funding-") ? `/bursaries/${encodeURIComponent(opportunityId)}` : opportunityId.includes("engineering") ? "/bursaries/engineering" : "/bursaries"); }
