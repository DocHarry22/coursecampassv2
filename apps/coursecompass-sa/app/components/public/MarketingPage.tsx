import Link from "next/link";
import { ArrowRight, BookOpen, Building2, CalendarDays, Check, Compass, FileText, GraduationCap, Lightbulb, Search, ShieldCheck, Sparkles, Target } from "lucide-react";

const icons = [Search, Target, GraduationCap, Building2, FileText, CalendarDays, Lightbulb, ShieldCheck, BookOpen, Compass];

export type MarketingFeature = { title: string; text: string; href?: string; meta?: string };

export function MarketingPage({ eyebrow, title, description, features, steps, primary = { label: "Get Started Free", href: "/signup" }, secondary, note, children, toolGuide = false }: {
  eyebrow: string;
  title: string;
  description: string;
  features: MarketingFeature[];
  steps?: string[];
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  note?: string;
  children?: React.ReactNode;
  toolGuide?: boolean;
}) {
  return <div className="marketing-page">
    <section className="marketing-hero"><div className="section-shell"><div><span><Sparkles size={14} />{eyebrow}</span><h1>{title}</h1><p>{description}</p><div><a className="button button-primary" href={primary.href}>{primary.label}</a>{secondary ? <Link className="button button-secondary" href={secondary.href}>{secondary.label}</Link> : null}</div></div><aside><span>COURSE COMPASS</span><strong>A clearer route from questions to next steps.</strong><div><Check size={17} />South African study context</div><div><Check size={17} />Transparent source status</div><div><Check size={17} />No admission guarantees</div></aside></div></section>
    <section className="section-shell marketing-feature-section"><header><span>WHAT YOU CAN DO</span><h2>Make each decision with more context.</h2><p>Bring discovery, comparison and planning together without hiding the details you still need to verify.</p></header><div className="marketing-feature-grid">{features.map((feature, index) => { const Icon = icons[index % icons.length]; const content = <><span><Icon size={23} /></span>{feature.meta ? <small>{feature.meta}</small> : null}<h3>{feature.title}</h3><p>{feature.text}</p>{feature.href ? <strong>Explore <ArrowRight size={15} /></strong> : null}</>; return feature.href ? <Link href={feature.href} key={feature.title}>{content}</Link> : <article key={feature.title}>{content}</article>; })}</div>{note ? <div className="marketing-note"><ShieldCheck size={18} /><p>{note}</p></div> : null}</section>
    {steps?.length ? <section className="marketing-steps"><div className="section-shell"><header><span>YOUR JOURNEY</span><h2>One practical step at a time.</h2></header><ol>{steps.map((step, index) => <li key={step}><b>{String(index + 1).padStart(2,"0")}</b><span>{step}</span></li>)}</ol></div></section> : null}
    {children}
    {toolGuide ? <section className="section-shell marketing-bottom-cta"><div><h2>Looking for another tool?</h2><p>Find courses, funding, past papers and more.</p></div><a className="button button-white" href="/product">All tools</a></section> :
    <section className="section-shell marketing-bottom-cta"><div><span>READY WHEN YOU ARE</span><h2>Build a plan you can understand and act on.</h2><p>Start as a guest, then create an account when you want to save progress.</p></div><Link className="button button-white" href="/signup">Get Started Free <ArrowRight size={17} /></Link></section>}
  </div>;
}
