import type { Metadata } from "next";
import Link from "next/link";
import { Clock, HelpCircle, Mail } from "lucide-react";
import { learnerPlans } from "@/lib/pricing";
import { ContactForm } from "./ContactForm";
export const metadata: Metadata = { alternates: { canonical: "/contact" }, title: "Contact Course Compass", description: "Contact Course Compass for student support, partnerships, technical support, media and general enquiries." };
export default async function ContactPage({ searchParams }: { searchParams: Promise<{ type?: string; plan?: string }> }) {
  const { type, plan } = await searchParams;
  const selectedPlan = learnerPlans.find((item) => item.id === plan && item.monthlyRand > 0);
  const organisationQuote = type === "school-partnership";
  const interest = type === "pricing";
  return <div className="contact-page"><section className="content-listing-hero section-shell"><span>CONTACT</span><h1>Tell us how we can help.</h1><p>Send an enquiry to the Course Compass support queue. Do not include passwords or identity documents.</p></section><section className="section-shell contact-layout"><ContactForm
    initialType={organisationQuote ? "School Partnership" : interest ? "Pricing and Plans" : ""}
    initialSubject={organisationQuote ? "School or organisation quote" : interest && selectedPlan ? `Interest in CourseCompass ${selectedPlan.name}` : interest ? "CourseCompass pricing enquiry" : ""}
    messageHint={organisationQuote ? "Include the estimated learner count, the support you need and any budget range you have in mind." : interest ? "Tell us which features you would use. There is no payment due when you enquire." : undefined}
  /><aside><div><Mail size={20}/><span><strong>Support email</strong><small>Formal public support address pending product-owner approval.</small></span></div><div><Clock size={20}/><span><strong>Business hours</strong><small>Published hours and response targets are pending operational confirmation.</small></span></div><div><HelpCircle size={20}/><span><strong>Quick answers</strong><small><Link href="/faq">Visit frequently asked questions</Link> before sending a general enquiry.</small></span></div></aside></section></div>}
