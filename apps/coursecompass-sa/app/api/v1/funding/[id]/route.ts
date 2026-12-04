import { apiError, apiSuccess } from "@/lib/api-response";
import { getFunding } from "@/lib/funding/server";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) { try {const f=await getFunding((await params).id);return f?apiSuccess(f):apiError(404,"FUNDING_NOT_FOUND","That funding route is not currently published.");}catch{return apiError(503,"FUNDING_UNAVAILABLE","The funding directory is temporarily unavailable.");} }
