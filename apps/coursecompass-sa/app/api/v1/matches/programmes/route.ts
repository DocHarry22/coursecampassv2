import { getPublishedOfferings } from "@/lib/catalogue/server";
import { assessOffering } from "@/lib/catalogue/model";
import {
  canonicalSubjectId,
  isProgrammeMatchInput,
  matchProgrammes,
  provinces,
  validateSubjectMarks,
} from "@/lib/coursecompass";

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

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizeInterestTag(value: string): string {
  const key = normalizeKey(value);
  const aliases: Record<string, string> = {
    computers: "computing",
    software: "computing",
    construction: "design_and_construction",
    design: "design_and_construction",
    environment_protection: "environment",
    environmental_protection: "environment",
    geology: "mining_and_earth",
    hands_on_work: "hands_on",
    maths: "mathematical_problem_solving",
    mathematics: "mathematical_problem_solving",
    mining: "mining_and_earth",
    practical: "hands_on",
    water: "water_and_sanitation",
  };
  return aliases[key] ?? key;
}

function normalizeInterests(value: unknown): unknown {
  if (Array.isArray(value)) {
    const entries: Array<[string, number]> = [];
    for (const item of value) {
      if (typeof item === "string" && item.trim()) {
        entries.push([normalizeInterestTag(item), 100]);
        continue;
      }
      if (!isRecord(item)) continue;
      const tag = item.tag ?? item.id ?? item.value ?? item.name;
      if (typeof tag !== "string" || !tag.trim()) continue;
      const normalizedScore = normalizeNumber(
        item.score ?? item.rating ?? item.weight ?? 100,
      );
      if (typeof normalizedScore !== "number") continue;
      const score =
        normalizedScore >= 1 && normalizedScore <= 5
          ? (normalizedScore - 1) * 25
          : normalizedScore;
      entries.push([normalizeInterestTag(tag), score]);
    }
    return Object.fromEntries(entries);
  }

  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([tag, score]) => [
      normalizeInterestTag(tag),
      normalizeNumber(score),
    ]),
  );
}

function normalizeInterestAnswers(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.map((answer) => {
    if (!isRecord(answer)) return answer;
    return {
      questionId: answer.questionId ?? answer.id,
      score: normalizeNumber(answer.score ?? answer.rating),
    };
  });
}

function normalizeStringArray(value: unknown): unknown {
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  if (!Array.isArray(value)) return value;
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeStudyRoutes(value: unknown): unknown {
  const items = normalizeStringArray(value);
  if (!Array.isArray(items)) return items;
  const aliases: Record<string, string> = {
    university: "university",
    "university-of-technology": "university_of_technology",
    uot: "university_of_technology",
    tvet: "tvet",
    vocational: "tvet",
    learnership: "learnership",
    apprenticeship: "apprenticeship",
    artisan: "apprenticeship",
    occupational: "occupational",
  };
  const supportedRoutes = [
    "university",
    "university_of_technology",
    "tvet",
    "learnership",
    "apprenticeship",
    "occupational",
  ];
  return [
    ...new Set(
      items.flatMap((item) => {
        const key = normalizeKey(item).replace(/_/g, "-");
        return key === "any" || key === "either" || key === "all"
          ? supportedRoutes
          : [aliases[key] ?? item];
      }),
    ),
  ];
}

function normalizeProvinces(value: unknown): unknown {
  const items = normalizeStringArray(value);
  if (!Array.isArray(items)) return items;
  return items.map((item) => {
    const key = normalizeKey(item);
    return provinces.find((province) => normalizeKey(province) === key) ?? item;
  });
}

function normalizeInstitutionIds(value: unknown): unknown {
  const items = normalizeStringArray(value);
  if (!Array.isArray(items)) return items;
  const aliases: Record<string, string> = {
    "university-of-the-witwatersrand": "wits",
    "university-of-pretoria": "up",
    "university-of-johannesburg": "uj",
    "sol-plaatje-university": "spu",
  };
  return items.map((item) => {
    const key = normalizeKey(item).replace(/_/g, "-");
    return aliases[key] ?? item.trim().toLowerCase();
  });
}

function normalizeBoolean(value: unknown): unknown {
  if (typeof value === "string" && value.toLowerCase() === "true") return true;
  if (typeof value === "string" && value.toLowerCase() === "false") return false;
  return value;
}

function normalizePreferences(value: unknown, parent: UnknownRecord): unknown {
  const preferences = isRecord(value) ? value : {};
  const studyRoutes =
    preferences.studyRoutes ??
    preferences.preferredRoutes ??
    preferences.routes ??
    parent.studyRoutes ??
    parent.preferredRoutes;
  const preferredProvinces =
    preferences.provinces ??
    preferences.preferredProvinces ??
    parent.provinces ??
    parent.preferredProvinces;
  const institutionIds =
    preferences.institutionIds ??
    preferences.preferredInstitutionIds ??
    preferences.institutions ??
    parent.institutionIds ??
    parent.preferredInstitutionIds;
  const willingToRelocate =
    preferences.willingToRelocate ?? parent.willingToRelocate;

  if (
    studyRoutes === undefined &&
    preferredProvinces === undefined &&
    institutionIds === undefined &&
    willingToRelocate === undefined
  ) {
    return undefined;
  }

  return {
    ...(studyRoutes !== undefined
      ? { studyRoutes: normalizeStudyRoutes(studyRoutes) }
      : {}),
    ...(preferredProvinces !== undefined
      ? { provinces: normalizeProvinces(preferredProvinces) }
      : {}),
    ...(institutionIds !== undefined
      ? { institutionIds: normalizeInstitutionIds(institutionIds) }
      : {}),
    ...(willingToRelocate !== undefined
      ? { willingToRelocate: normalizeBoolean(willingToRelocate) }
      : {}),
  };
}

function success(data: unknown, resultCount: number): Response {
  return Response.json(
    {
      ok: true,
      data,
      meta: {
        apiVersion: API_VERSION,
        timestamp: new Date().toISOString(),
        resultCount,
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
  input.interests = normalizeInterests(input.interests ?? value.interests);
  input.interestAnswers = normalizeInterestAnswers(
    input.interestAnswers ?? value.interestAnswers,
  );
  input.preferences = normalizePreferences(
    input.preferences ?? value.preferences,
    { ...value, ...input },
  );
  input.nearApsThreshold = normalizeNumber(
    input.nearApsThreshold ?? value.nearApsThreshold,
  );
  input.nearSubjectThreshold = normalizeNumber(
    input.nearSubjectThreshold ?? value.nearSubjectThreshold,
  );

  // The public API always matches against the server's reviewed catalogue.
  delete input.programmes;
  delete input.catalogue;
  delete input.weights;

  return input;
}

export async function POST(request: Request): Promise<Response> {
  const parsed = await readJson(request);
  if (!parsed.ok) return parsed.response;

  const input = normalizeInput(parsed.value);
  const subjectIssues = isRecord(input)
    ? validateSubjectMarks(input.subjects)
    : [];
  if (
    isRecord(input) &&
    Array.isArray(input.subjects) &&
    input.subjects.length > 20
  ) {
    subjectIssues.push({
      path: "subjects",
      code: "out_of_range",
      message: "Add no more than 20 subjects.",
    });
  }
  if (subjectIssues.length > 0) {
    return failure(
      422,
      "VALIDATION_ERROR",
      "Check the programme matching details and try again.",
      subjectIssues.map((issue) => `${issue.path}: ${issue.message}`),
    );
  }

  if (!isProgrammeMatchInput(input)) {
    return failure(
      422,
      "VALIDATION_ERROR",
      "Check the programme matching details and try again.",
      [
        "subjects must contain valid subject identifiers and marks from 0 to 100.",
        "interests, preferences and nearApsThreshold must use supported values when supplied.",
      ],
    );
  }

  const optionIssues: string[] = [];
  const supportedRoutes = new Set([
    "university",
    "university_of_technology",
    "tvet",
    "learnership",
    "apprenticeship",
    "occupational",
  ]);
  if (
    input.preferences?.studyRoutes?.some(
      (route) => !supportedRoutes.has(route),
    )
  ) {
    optionIssues.push("preferences.studyRoutes contains an unsupported study route.");
  }
  if (
    input.preferences?.provinces?.some(
      (province) => !provinces.includes(province),
    )
  ) {
    optionIssues.push("preferences.provinces contains an unsupported province.");
  }
  if (input.nearApsThreshold !== undefined && input.nearApsThreshold > 10) {
    optionIssues.push("nearApsThreshold must be between 0 and 10.");
  }
  if (
    input.nearSubjectThreshold !== undefined &&
    input.nearSubjectThreshold > 20
  ) {
    optionIssues.push("nearSubjectThreshold must be between 0 and 20.");
  }
  if (optionIssues.length > 0) {
    return failure(
      422,
      "VALIDATION_ERROR",
      "Check the programme matching options and try again.",
      optionIssues,
    );
  }

  try {
    const offerings = await getPublishedOfferings();
    const matches = offerings.filter((item) => (!input.preferences?.institutionIds?.length || input.preferences.institutionIds.includes(item.institutionId)) && (!input.preferences?.studyRoutes?.length || (item.studyMode==="Apprenticeship" ? input.preferences.studyRoutes.some(route => route==="tvet" || route==="apprenticeship") : input.preferences.studyRoutes.includes("university"))) && (!input.preferences?.provinces?.length || input.preferences.willingToRelocate || input.preferences.provinces.includes(item.province as typeof provinces[number]))).map((item) => assessOffering(item, input.subjects));
    return success(matches, matches.length);
  } catch {
    return failure(
      503,
      "PROGRAMME_MATCHING_FAILED",
      "Programme matches could not be calculated. Please try again.",
    );
  }
}
