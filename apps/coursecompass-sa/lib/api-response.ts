const API_VERSION = "v1";
const MAX_REQUEST_BYTES = 128 * 1024;
const responseHeaders = {
  "Cache-Control": "no-store, max-age=0",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
};

export function apiSuccess(data: unknown, status = 200): Response {
  return Response.json(
    { ok: true, data, meta: { apiVersion: API_VERSION, timestamp: new Date().toISOString() } },
    { status, headers: responseHeaders },
  );
}

export function apiError(status: number, code: string, message: string, details?: string[]): Response {
  return Response.json(
    {
      ok: false,
      error: { code, message, ...(details?.length ? { details } : {}) },
      meta: { apiVersion: API_VERSION, timestamp: new Date().toISOString() },
    },
    { status, headers: responseHeaders },
  );
}

export async function readJsonObject(request: Request): Promise<
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; response: Response }
> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return { ok: false, response: apiError(415, "UNSUPPORTED_MEDIA_TYPE", "Send this request as application/json.") };
  }
  const declaredSize = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredSize) && declaredSize > MAX_REQUEST_BYTES) {
    return { ok: false, response: apiError(413, "PAYLOAD_TOO_LARGE", "The request is too large.") };
  }
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return { ok: false, response: apiError(400, "INVALID_BODY", "The request body could not be read.") };
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_REQUEST_BYTES) {
    return { ok: false, response: apiError(413, "PAYLOAD_TOO_LARGE", "The request is too large.") };
  }
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return { ok: false, response: apiError(422, "VALIDATION_ERROR", "A JSON object is required.") };
    }
    return { ok: true, value: value as Record<string, unknown> };
  } catch {
    return { ok: false, response: apiError(400, "INVALID_JSON", "The request body is not valid JSON.") };
  }
}

export function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}


export function isUniqueConflict(error: unknown): boolean {
  return /UNIQUE constraint failed|SQLITE_CONSTRAINT_UNIQUE/i.test(error instanceof Error ? error.message : String(error));
}
