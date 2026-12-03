"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Minus } from "lucide-react";

const plans = [
  { name: "Free", description: "For students starting their research and building a shortlist.", action: "Get Started Free", href: "/signup", features: ["APS calculation", "Basic course search", "Institution exploration", "Limited saved choices", "Deadline browsing"] },
  { name: "Pro", description: "For deeper matching, planning and application organisation.", action: "Join the waitlist", href: "/contact?type=pricing", featured: true, features: ["Advanced course matching", "Unlimited saved items", "Application tracker", "Deadline reminders", "Advanced comparison", "Career planning tools"] },
  { name: "School or Organisation", description: "For counsellors, cohorts and education-support teams.", action: "Contact Sales", href: "/contact?type=school-partnership", features: ["Student management", "Counsellor dashboard", "Cohort analytics", "Bulk onboarding", "Reporting", "Administrative controls"] },
];
export function PricingClient() { const [annual,setAnnual]=useState(true); return <>
  <div className="pricing-toggle" aria-label="Billing period"><button className={!annual ? "is-active" : ""} onClick={() => setAnnual(false)} type="button">Monthly</button><button className={annual ? "is-active" : ""} onClick={() => setAnnual(true)} type="button">Annual <span>future billing</span></button></div>
  <div className="pricing-grid">{plans.map((plan) => <article className={plan.featured ? "is-featured" : ""} key={plan.name}>{plan.featured ? <span className="pricing-badge">PLANNED TIER</span> : null}<h2>{plan.name}</h2><p>{plan.description}</p><div className="pricing-price">{plan.name === "Free" ? <><strong>R0</strong><span>/ forever</span></> : <><strong>Coming Soon</strong><span>{annual ? "annual option planned" : "monthly option planned"}</span></>}</div><Link className={`button ${plan.featured ? "button-primary" : "button-secondary"}`} href={plan.href}>{plan.action}</Link><ul>{plan.features.map((feature) => <li key={feature}><Check size={16} />{feature}</li>)}</ul></article>)}</div>
  <div className="pricing-comparison"><h2>Feature comparison</h2>{["APS calculation", "Course search", "Saved choices", "Application tracker", "Advanced matching", "Counsellor workspace"].map((feature,index) => <div key={feature}><strong>{feature}</strong><span><Check size={15} /></span><span>{index < 5 ? <Check size={15} /> : <Minus size={15} />}</span><span>{index === 0 || index === 1 || index === 5 ? <Check size={15} /> : <Minus size={15} />}</span></div>)}</div>
  </>; }
