import { apiError, apiSuccess } from "@/lib/api-response";
import { getPublishedOffering } from "@/lib/catalogue/server";
export const runtime = "edge";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try { const { id } = await params; const offering = await getPublishedOffering(id); return offering ? apiSuccess(offering) : apiError(404, "OFFERING_NOT_FOUND", "That published offering was not found."); }
  catch { return apiError(503, "CATALOGUE_UNAVAILABLE", "The published catalogue is temporarily unavailable."); }
}
