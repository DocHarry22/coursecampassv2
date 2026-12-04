import {
  canonicalSubjectId,
  calculateAps,
  isApsCalculationInput,
  isSubjectMarks,
  validateSubjectMarks,
} from "@/lib/coursecompass";
import { admissionScoreRules, calculateAdmissionScore } from "@/lib/admission-rules";

const API_VERSION = "v1" as const;
const MAX_REQUEST_BYTES = 64 * 1024;
const RESPONSE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

type UnknownRecord = Record<string, unknown>;
type ParsedBody =
  | { ok: true; value: unknown }
  | { ok: false; response: Response };

export const runtime = "edge";

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeNumber(value: unknown): unknown {
  if (typeof value !== "string" || !value.trim()) return value;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : value;
}

function normalizeSubjectMarks(value: unknown): unknown {
  if (!Array.isArray(value)) return value;

  return value.map((entry) => {
    if (!isRecord(entry)) return entry;

    const rawSubject =
      entry.subjectId ?? entry.subject ?? entry.name ?? entry.subjectName;
    const rawMark = entry.mark ?? entry.percentage ?? entry.score;
    const subjectName =
      typeof entry.subjectName === "string"
        ? entry.subjectName
        : typeof entry.name === "string"
          ? entry.name
          : undefined;

    return {
      subjectId:
        typeof rawSubject === "string"
          ? canonicalSubjectId(rawSubject)
          : rawSubject,
      mark: normalizeNumber(rawMark),
      ...(subjectName ? { subjectName } : {}),
    };
  });
}

function normalizeMethodId(value: unknown): unknown {
  if (typeof value !== "string") return value;

  const key = value.trim().toLowerCase().replace(/[\s_]+/g, "-");
  const aliases: Record<string, string> = {
    general: "general-demo",
    nsc: "general-demo",
    "general-nsc": "general-demo",
    "general-demo": "general-demo",
    nwu: "nwu-aps-2027",
    "north-west-university": "nwu-aps-2027",
    wits: "wits-aps-2027",
    "wits-demo": "wits-demo",
    "university-of-the-witwatersrand": "wits-aps-2027",
    up: "up-aps-2027",
    "up-demo": "up-demo",
    "university-of-pretoria": "up-aps-2027",
    uj: "uj-aps-2027",
    "uj-demo": "uj-demo",
    "university-of-johannesburg": "uj-aps-2027",
  };

  return aliases[key] ?? value.trim();
}

function normalizeBoolean(value: unknown): unknown {
  if (typeof value === "string" && value.toLowerCase() === "true") return true;
  if (typeof value === "string" && value.toLowerCase() === "false") return false;
  return value;
}

function success(data: unknown): Response {
  return Response.json(
    {
      ok: true,
      data,
      meta: {
        apiVersion: API_VERSION,
        timestamp: new Date().toISOString(),
      },
    },
    { status: 200, headers: RESPONSE_HEADERS },
  );
}

function failure(
  status: number,
  code: string,
  message: string,
  details?: readonly string[],
): Response {
  return Response.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
      meta: {
        apiVersion: API_VERSION,
        timestamp: new Date().toISOString(),
      },
    },
    { status, headers: RESPONSE_HEADERS },
  );
}

async function readJson(request: Request): Promise<ParsedBody> {
  const contentType = request.headers.get("content-type");
  if (contentType && !contentType.toLowerCase().includes("json")) {
    return {
      ok: false,
      response: failure(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "Send the request as application/json.",
      ),
    };
  }

  const declaredBytes = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredBytes) && declaredBytes > MAX_REQUEST_BYTES) {
    return {
      ok: false,
      response: failure(413, "PAYLOAD_TOO_LARGE", "The request is too large."),
    };
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return {
      ok: false,
      response: failure(400, "INVALID_REQUEST_BODY", "The request body could not be read."),
    };
  }

  if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
    return {
      ok: false,
      response: failure(413, "PAYLOAD_TOO_LARGE", "The request is too large."),
    };
  }

  if (!rawBody.trim()) {
    return {
      ok: false,
      response: failure(400, "EMPTY_REQUEST_BODY", "Add a JSON request body."),
    };
  }

  try {
    return { ok: true, value: JSON.parse(rawBody) as unknown };
  } catch {
    return {
      ok: false,
      response: failure(400, "INVALID_JSON", "The request body is not valid JSON."),
    };
  }
}

function normalizeInput(value: unknown): unknown {
  if (!isRecord(value)) return value;

  const wrapped = isRecord(value.input)
    ? value.input
    : isRecord(value.profile)
      ? value.profile
      : isRecord(value.academicProfile)
        ? value.academicProfile
        : value;
  const input: UnknownRecord = { ...wrapped };

  input.subjects = normalizeSubjectMarks(input.subjects ?? value.subjects);
  input.methodId = normalizeMethodId(
    input.methodId ??
      value.methodId ??
      value.apsMethodId ??
      value.ruleId ??
      value.institutionId,
  );
  input.includeLifeOrientation = normalizeBoolean(
    input.includeLifeOrientation ??
      value.includeLifeOrientation ??
      value.includeLO,
  );

  return input;
}

export async function POST(request: Request): Promise<Response> {
  const parsed = await readJson(request);
  if (!parsed.ok) return parsed.response;

  const input = normalizeInput(parsed.value);
  const subjectIssues = isRecord(input)
    ? validateSubjectMarks(input.subjects)
    : [];
  if (isRecord(input) && Array.isArray(input.subjects)) {
    if (input.subjects.length === 0) {
      subjectIssues.push({
        path: "subjects",
        code: "required",
        message: "Add at least one subject and mark.",
      });
    }
    if (input.subjects.length > 20) {
      subjectIssues.push({
        path: "subjects",
        code: "out_of_range",
        message: "Add no more than 20 subjects.",
      });
    }
  }
  if (subjectIssues.length > 0) {
    return failure(
      422,
      "VALIDATION_ERROR",
      "Check the APS calculation details and try again.",
      subjectIssues.map((issue) => `${issue.path}: ${issue.message}`),
    );
  }

  const officialRule = isRecord(input) && typeof input.methodId === "string"
    ? admissionScoreRules.find((rule) => rule.id === input.methodId)
    : undefined;
  if (officialRule) {
    if (!isRecord(input) || !isSubjectMarks(input.subjects)) return failure(422, "VALIDATION_ERROR", "Add valid subjects and percentage marks.");
    const result = calculateAdmissionScore(officialRule.id, input.subjects);
    return success({ ...result, total: result.score, method: { id: officialRule.id, name: officialRule.scoreName, confidence: officialRule.confidence, source: officialRule.source } });
  }

  if (!isApsCalculationInput(input)) {
    return failure(
      422,
      "VALIDATION_ERROR",
      "Check the APS calculation details and try again.",
      [
        "subjects must contain valid subject identifiers and marks from 0 to 100.",
        "methodId and includeLifeOrientation are optional but must use supported values.",
      ],
    );
  }

  try {
    return success(calculateAps(input));
  } catch {
    return failure(
      500,
      "CALCULATION_FAILED",
      "The APS calculation could not be completed. Please try again.",
    );
  }
}
