const API_VERSION = "v1" as const;
const RESPONSE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

export const runtime = "edge";

export function GET(): Response {
  const timestamp = new Date().toISOString();

  return Response.json(
    {
      ok: true,
      data: {
        service: "coursecompass-api",
        status: "ok",
      },
      meta: {
        apiVersion: API_VERSION,
        timestamp,
      },
    },
    { status: 200, headers: RESPONSE_HEADERS },
  );
}
