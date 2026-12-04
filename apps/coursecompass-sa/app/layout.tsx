import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { PublicUtilities } from "./components/public/PublicUtilities";
import "./globals.css";
import "./applications/guided.css";
import "./bursaries/funding.css";
import "./admin/admin-portal.css";

const fallbackOrigin = process.env.NEXT_PUBLIC_SITE_URL ?? "https://coursecompass.co.za";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const forwardedHost = requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim() ??
    (host?.startsWith("localhost") ? "http" : "https");

  let origin = fallbackOrigin;
  if (host) {
    try {
      origin = new URL(`${protocol}://${host}`).origin;
    } catch {
      origin = fallbackOrigin;
    }
  }
  const socialImage = new URL("/og-public.png", origin).toString();

  return {
    metadataBase: new URL(origin),
    title: {
      default: "Course Compass | Find the right study path",
      template: "%s | Course Compass",
    },
    description:
      "Discover South African courses, compare institutions, calculate APS and organise applications with Course Compass.",
    applicationName: "Course Compass",
    keywords: [
      "APS calculator South Africa",
      "engineering careers",
      "TVET pathways",
      "South African university programmes",
      "artisan careers",
    ],
    openGraph: {
      type: "website",
      siteName: "Course Compass",
      title: "Find the Right Path. Build Your Future.",
      description: "Discover courses, compare institutions and build a practical South African study plan.",
      images: [{ url: socialImage, width: 1736, height: 909, alt: "Course Compass dashboard and study-planning overview" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Find the Right Path. Build Your Future.",
      description: "Discover courses, compare institutions and build a practical South African study plan.",
      images: [socialImage],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content">{children}</main>
        <SiteFooter />
        <PublicUtilities />
      </body>
    </html>
  );
}
