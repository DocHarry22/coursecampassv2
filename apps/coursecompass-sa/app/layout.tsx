import "./components/access/access.css";
import type { Metadata } from "next";
import {publicOrigin as origin} from "@/lib/public-site";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { PublicUtilities } from "./components/public/PublicUtilities";
import "./globals.css";
import "./components/catalogue/course-detail.css";
import "./applications/guided.css";
import "./bursaries/funding.css";
import "./admin/admin-portal.css";

export function generateMetadata(): Metadata {
  const socialImage = new URL("/og-public.png", origin).toString();

  return {
    metadataBase: new URL(origin),
    title: {
      default: "Course Compass | Find the right study path",
      template: "%s | Course Compass",
    },
    description:
      "Discover South African courses, browse institutions, calculate APS and organise applications with Course Compass.",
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
      description: "Discover courses, browse institutions and build a practical South African study plan.",
      images: [{ url: socialImage, width: 1736, height: 909, alt: "Course Compass dashboard and study-planning overview" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Find the Right Path. Build Your Future.",
      description: "Discover courses, browse institutions and build a practical South African study plan.",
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
    <html lang="en-ZA">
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
