/**
 * Minimal bindings used by the portable Vinext starter at type-check time.
 * Sites injects the full Cloudflare runtime contracts during its build.
 */
interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(
    statements: D1PreparedStatement[],
  ): Promise<D1Result<T>[]>;
  exec(query: string): Promise<{ count: number; duration: number }>;
  dump(): Promise<ArrayBuffer>;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(columnName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  raw<T = unknown[]>(): Promise<T[]>;
}

interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: {
    changes?: number;
    last_row_id?: number;
    duration?: number;
  };
}

declare module "cloudflare:workers" {
  export const env: {
    DB?: D1Database;
    RESOURCE_PDF_ENABLED?: string;
    BUCKET?: {
      put(key: string, data: Uint8Array): Promise<unknown>;
      get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
      delete(key: string): Promise<void>;
    };
    COURSECOMPASS_ADMIN_EMAILS?: string;
    COURSECOMPASS_EDITOR_EMAILS?: string;
    COURSECOMPASS_ADMIN_SEED_DATA?: string;
    COURSECOMPASS_PROFILE_KEY?: string;
    FUNDING_SEARCH_API_KEY?: string;
    FUNDING_SEARCH_STORE_RESULTS?: string;
    RESOURCE_CONTRIBUTION_DAILY_POINTS_CAP?: string;
    RESOURCE_CONTRIBUTIONS_ENABLED?: string;
  };
}
