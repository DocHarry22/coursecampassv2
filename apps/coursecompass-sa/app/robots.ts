import type { MetadataRoute } from "next";

// Replace the fallback by setting NEXT_PUBLIC_SITE_URL when the custom domain is live.
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://coursecompass.co.za"
).replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/account",
        "/admin",
        "/dashboard",
        "/login",
        "/register",
        "/report",
        "/results",
      ],
    },
    host: SITE_URL,
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
