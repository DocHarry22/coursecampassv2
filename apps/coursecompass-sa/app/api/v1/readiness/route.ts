import { getD1 } from "@/db/runtime";

export const runtime = "edge";

// Liveness is /health. Readiness must exercise storage without changing it.
export async function GET(): Promise<Response> {
  let ready = false;
  try {
    const row = await getD1().prepare("SELECT 1 AS ready").first<{ ready: number }>();
    ready = row?.ready === 1;
  } catch {
    // Never expose binding names, database errors or credentials publicly.
  }
  return Response.json({
    ok: ready,
    data: { service: "coursecompass-api", status: ready ? "ready" : "unavailable", storage: ready ? "reachable" : "unavailable" },
    meta: { apiVersion: "v1", timestamp: new Date().toISOString() },
  }, { status: ready ? 200 : 503, headers: { "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff" } });
}
