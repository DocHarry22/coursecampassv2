"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
const faqs = [
  ["General", "What is Course Compass?", "Course Compass is a South African study and career-planning platform for discovering, comparing and organising education pathways."],
  ["Accounts", "Do I need an account to explore?", "No. Public discovery and general guidance are guest-first. Sign in when you want to save private progress."],
  ["APS calculation", "Does one APS work for every university?", "No. Institutions and faculties may use different methods, exclusions and requirements."],
  ["Courses", "Does a course match guarantee admission?", "No. A match is an explained planning signal, not an offer or admission guarantee."],
  ["Institutions", "Are institution rankings shown?", "No unsupported rankings are published. Profiles focus on source status and practical comparison details."],
  ["Applications", "Does Course Compass submit applications?", "No. Use each institution's official application process. The dashboard helps you organise your work."],
  ["Bursaries", "How should I verify a bursary?", "Check the official sponsor source, criteria, closing date, documents and last-verified status before applying."],
  ["Pricing", "What does Pro cost?", "Final prices have not been approved, so Pro is labelled Coming Soon rather than showing an invented amount."],
  ["Data privacy", "Are guest marks saved?", "No. Guest marks remain in the active tool and are not stored by Course Compass."],
  ["Technical support", "How can I get help?", "Use the contact form and choose Technical Support so the enquiry reaches the support queue."],
];
export function FAQClient() { const [query,setQuery]=useState(""); const visible=useMemo(()=>faqs.filter((item)=>item.join(" ").toLowerCase().includes(query.toLowerCase())),[query]); return <><label className="faq-search"><Search size={19} /><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search questions and answers" aria-label="Search frequently asked questions" /></label><div className="faq-list">{visible.map(([category,question,answer])=><details key={question}><summary><span>{category}</span>{question}</summary><p>{answer}</p></details>)}{visible.length===0?<p className="faq-empty">No matching questions. Try a broader search or contact support.</p>:null}</div></>; }
