import { finderUrl, readFilters } from "../product/finder";

// Use the request URL so the router's page probe cannot discard shared filters.
export function GET(request: Request) {
  return new Response(null, { status: 308, headers: {
    Location: finderUrl(readFilters(new URL(request.url).searchParams)),
  } });
}
