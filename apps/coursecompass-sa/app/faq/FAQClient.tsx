"use client";
import { useMemo, useState } from "react";
import { learnerPlans } from "@/lib/pricing";
import { Search } from "lucide-react";
const faqs = [
  ["General", "What is Course Compass?", "Course Compass is a South African study and career-planning platform for discovering, comparing and organising education pathways."],
  ["Accounts", "Do I need an account to explore?", "No. Public discovery and general guidance are guest-first. Sign in when you want to save private progress."],
  ["APS calculation", "Does one APS work for every university?", "No. Institutions and faculties may use different methods, exclusions and requirements."],
  ["Courses", "Does a course match guarantee admission?", "No. A match is an explained planning signal, not an offer or admission guarantee."],
  ["Institutions", "Are institution rankings shown?", "No unsupported rankings are published. Profiles focus on source status and practical comparison details."],
  ["Applications", "Does Course Compass submit applications?", "No. Use each institution's official application process. The dashboard helps you organise your work."],
  ["Bursaries", "How should I verify a bursary?", "Check the official sponsor source, criteria, closing date, documents and last-verified status before applying."],
  ["Pricing", "What does Pro cost?", `Pro is listed at R${learnerPlans.find(plan=>plan.id==="pro")!.monthlyRand} per month. Paid plans accept enquiries only. An enquiry does not start a subscription or unlock tools.`],
  ["Pricing", "Which tools can I use for free?", "Browse courses, check APS, review published funding and practise a fictional application as a guest. Sign in to save records. The dashboard also needs a completed private profile."],
  ["Applications", "Can I rely on automatic reminders?", "Check dates with each provider. Free funding watches cover supported changes. Automatic Pro reminders and digest delivery are still planned."],
  ["Applications", "Can I use the helper on a phone?", "Mobile preparation is a limited preview with fictional answers in one tab. Real applications stay manual. Installed browsers and phone compatibility are unverified."],
  ["Data privacy", "Are guest marks saved?", "Guest calculations do not create a saved academic profile. Sign in and choose Save to keep your marks in your account."],
  ["Technical support", "How can I get help?", "Use the contact form and choose Technical Support so the enquiry reaches the support queue."],
];
export function FAQClient() { const [query,setQuery]=useState(""); const visible=useMemo(()=>faqs.filter((item)=>item.join(" ").toLowerCase().includes(query.toLowerCase())),[query]); return <><label className="faq-search"><Search size={19} /><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search questions and answers" aria-label="Search frequently asked questions" /></label><div className="faq-list">{visible.map(([category,question,answer])=><details key={question}><summary><span>{category}</span>{question}</summary><p>{answer}</p></details>)}{visible.length===0?<p className="faq-empty">No matching questions. Try a broader search or contact support.</p>:null}</div></>; }
