import type { Metadata } from "next";
import Link from "next/link";
import { FAQClient } from "./FAQClient";
export const metadata: Metadata = { alternates: { canonical: "/faq" }, title: "Frequently asked questions", description: "Answers about Course Compass accounts, APS, courses, applications, bursaries, pricing and privacy." };
export default function FAQPage() { return <div className="faq-page"><section className="content-listing-hero section-shell"><span>HELP CENTRE</span><h1>Questions are part of making a good plan.</h1><p>Search quick answers about the platform, your data and the guidance you see.</p></section><section className="section-shell faq-content"><FAQClient /><aside><Link href="/pricing#features-pro">Check Pro features</Link> · <Link href="/product/devices">Check supported devices</Link> · Still need help? <Link href="/contact">Contact Course Compass</Link>.</aside></section></div>; }
