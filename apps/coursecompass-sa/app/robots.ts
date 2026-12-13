import type { MetadataRoute } from "next";

import {publicOrigin as SITE_URL} from "@/lib/public-site";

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
        "/sharing/",
        "/applications",
        "/application-profile",
        "/apply",
        "/calendar",
        "/alerts",
        "/scenarios/",
        "/compare/",
        "/resources/saved",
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
