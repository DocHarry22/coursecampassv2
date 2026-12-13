/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

function withSecurityHeaders(response: Response, request?: Request): Response {
  const headers = new Headers(response.headers);
  headers.set("Content-Security-Policy", "base-uri 'self'; object-src 'none'; frame-ancestors 'none'");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  const pathname = request ? new URL(request.url).pathname.replace(/\.rsc$/, "") : "";
  if (/^\/(?:pricing|product|application-deadlines|deadlines|courses|bursaries|aps-calculator|funding\/plan)(?:\/|$)/.test(pathname)) headers.set("Cache-Control","no-store, max-age=0");
  if (/^\/(?:resources(?:\/|$)|sitemap\.xml$)/.test(pathname)) headers.set("Cache-Control", "no-store, max-age=0");
  if (request && (request.headers.has("oai-authenticated-user-email") || request.headers.get("cookie")?.includes("__Host-cc-preview=") || /^\/(?:(?:api\/)?admin\/plans|application-profile|apply|applications|sharing|dashboard|alerts|calendar|account|compare|scenarios|api\/v1\/(?:compare|scenarios|application-companion)|funding\/tracker|resources\/(?:saved|contribute|contributions)|(?:api\/)?admin\/(?:resource-contributions|resource-library)|api\/v1\/me)(?:\/|$)/.test(pathname))) {
    headers.set("Cache-Control", "private, no-store, max-age=0");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Preserve only a public dashboard tab through the pre-render redirect check.
    // Never trust a caller-supplied header or carry arbitrary query fields.
    if (url.pathname === "/dashboard" || url.pathname === "/dashboard.rsc") {
      const headers = new Headers(request.headers);
      const view = url.searchParams.get("view");
      headers.delete("x-cc-dashboard-view");
      if (view && ["profiles", "applications", "account", "saved"].includes(view)) {
        headers.set("x-cc-dashboard-view", view);
      }
      request = new Request(request, { headers });
    }

    // Even stale preview tabs cannot initiate production writes.
    if (/(?:^|;\s*)__Host-cc-preview=/.test(request.headers.get("cookie")??"") &&
        !["GET","HEAD","OPTIONS"].includes(request.method) &&
        !["/api/plan-preview","/api/v1/aps/calculate","/api/v1/eligibility/check","/api/v1/matches/programmes","/api/v1/matches/careers","/api/v1/funding/matches"].includes(url.pathname)) {
      return withSecurityHeaders(Response.json({ok:false,error:{code:"PREVIEW_READ_ONLY",message:"Read-only preview. No changes were saved."}},{status:403}),request);
    }
    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      const imageResponse = await handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
      return withSecurityHeaders(imageResponse);
    }

    return withSecurityHeaders(await handler.fetch(request, env, ctx), request);
  },
};

export default worker;
