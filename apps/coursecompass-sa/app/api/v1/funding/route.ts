import { apiError, apiSuccess } from "@/lib/api-response";
import { getFundingRecords } from "@/lib/funding/server";
import { filterFunding } from "@/lib/funding/model";
export const runtime = "edge";
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const page = Number(p.get("page") ?? 1), pageSize = Number(p.get("pageSize") ?? 20);
  if (!Number.isInteger(page) || page<1 || page>1000 || !Number.isInteger(pageSize) || pageSize<1 || pageSize>100) return apiError(422,"INVALID_PAGE","Choose a positive page and a page size from 1 to 100.");
  try { const all=await getFundingRecords(); const rows=filterFunding(all,p); return apiSuccess({items:rows.slice((page-1)*pageSize,page*pageSize),total:rows.length,page,pageSize,scope:"Reviewed initial coverage; not an exhaustive national directory.",timezone:"Africa/Johannesburg"}); }
  catch { return apiError(503,"FUNDING_UNAVAILABLE","The funding directory is temporarily unavailable. Please try again."); }
}
