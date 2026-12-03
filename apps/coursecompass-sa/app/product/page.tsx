import type { Metadata } from "next";
import { MarketingPage } from "@/app/components/public/MarketingPage";

export const metadata: Metadata = { title: "Course Compass product", description: "Explore Course Compass discovery, matching, APS, funding and application-planning tools.", alternates: { canonical: "/product" } };
export default function ProductPage() { return <MarketingPage eyebrow="THE COURSE COMPASS ECOSYSTEM" title="Everything you need to turn study questions into a practical plan." description="Discover options, understand how they fit, save the strongest possibilities and keep the next step visible." secondary={{ label: "See How It Works", href: "/product/how-it-works" }} features={[
  { title: "Course discovery", text: "Search degrees, diplomas, certificates, TVET and occupational pathways.", href: "/courses" },
  { title: "Course matching", text: "Use marks, subjects, interests and preferences to explain likely fit.", href: "/product/course-matching" },
  { title: "APS calculation", text: "Compare general and source-linked institution scoring methods.", href: "/product/aps-calculator" },
  { title: "Institution comparison", text: "Understand provider type, province, programmes and research status.", href: "/institutions" },
  { title: "Funding discovery", text: "Explore bursary, scholarship, learnership and public-funding guidance.", href: "/scholarships" },
  { title: "Application planning", text: "Save choices, track progress and organise document tasks.", href: "/product/application-tracker" },
  { title: "Deadline reminders", text: "Review source-linked dates and build your own calendar.", href: "/deadlines" },
  { title: "Career guidance", text: "Connect work interests to useful subjects, skills and study routes.", href: "/product/career-guidance" },
  { title: "Saved plans", text: "Sign in only when you are ready to keep your research together.", href: "/dashboard" },
]} note="Free and future paid capabilities are separated on the Pricing page. No commercial price is presented until it has been approved by the product owner." />; }
