import { getD1 } from "@/db/runtime";
import { apiError, readJsonObject } from "@/lib/api-response";
import { searchTopic } from "@/lib/resources/demand";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") !== "same-origin") {
    return apiError(403, "SAME_ORIGIN_REQUIRED", "Use the resource library.");
  }
  const body = await readJsonObject(request);
  if (!body.ok) return body.response;
  const topic = typeof body.value.topic === "string" && searchTopic(body.value.topic);
  if (!topic) return apiError(422, "UNKNOWN_TOPIC", "Choose a catalogue topic.");
  const today = new Date().toISOString().slice(0, 10);
  const cutoff = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const db = getD1();
  await db.batch([
    db.prepare(`INSERT INTO library_demand(day,topic,count) VALUES(?,?,1)
      ON CONFLICT(day,topic) DO UPDATE SET count = MIN(count + 1, 10000)`).bind(today, topic),
    db.prepare("DELETE FROM library_demand WHERE day < ?").bind(cutoff),
  ]);
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
