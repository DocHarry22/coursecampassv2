// Public and signed-out route tests must not touch bound Cloudflare resources.
// An empty env makes accidental database access fail loudly while allowing the
// production worker bundle to load in Node's test runner.
export const env = Object.freeze({});
