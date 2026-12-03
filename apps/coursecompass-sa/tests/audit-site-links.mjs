const origin = process.env.SITE_AUDIT_ORIGIN ?? "http://localhost:3000";
const sitemapResponse = await fetch(`${origin}/sitemap.xml`);
if (!sitemapResponse.ok) throw new Error(`Could not load sitemap: ${sitemapResponse.status}`);

const sitemapXml = await sitemapResponse.text();
const routePaths = Array.from(sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => new URL(match[1]).pathname);
const paths = new Set(["/", ...routePaths]);
const platformPaths = new Set(["/signin-with-chatgpt", "/signout-with-chatgpt", "/callback"]);

for (const path of [...paths]) {
  const response = await fetch(`${origin}${path}`);
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  const html = await response.text();
  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    if (match[1].startsWith("#") || match[1].startsWith("data:") || match[1].startsWith("mailto:")) continue;
    const url = new URL(match[1], origin);
    if (url.origin === origin && !url.pathname.startsWith("/api/") && !platformPaths.has(url.pathname)) paths.add(`${url.pathname}${url.search}`);
  }
}

const failures = [];
for (const path of paths) {
  const response = await fetch(`${origin}${path}`, { redirect: "manual" });
  if (response.status >= 400) failures.push(`${response.status} ${path}`);
}

if (failures.length) throw new Error(`Broken internal links:\n${failures.join("\n")}`);
console.log(`Checked ${paths.size} internal routes without a broken destination.`);
