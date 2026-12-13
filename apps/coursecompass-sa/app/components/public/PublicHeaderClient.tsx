"use client";
import Link from "next/link";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Compass, Globe2, Menu, Search, UserRound, X } from "lucide-react";

// Use document navigation for the global menu, including routes that redirect during sign-in.
type NavItem = { href: string; label: string; description?: string };
type NavGroup = { label: string; href: string; items?: NavItem[] };

const navigation: NavGroup[] = [
  { label: "Product", href: "/product", items: [
    { href: "/product?goal=study#study-routes", label: "Find a study route", description: "Start with an interest or a course" },
    { href: "/product?goal=apply&status=preview", label: "Application previews", description: "Check limited tools and plan access" },
    { href: "/product/how-it-works", label: "How It Works", description: "From marks to a practical study plan" },
    { href: "/product?goal=study&q=course+comparison", label: "Compare courses", description: "Check course fit, campuses and intakes" },
    { href: "/product?q=what+if", label: "What if my marks improve?", description: "Check hypothetical changes and plan access" },
    { href: "/product?q=backup+plan", label: "Backup plans", description: "Explore alternatives and save private plans" },
    { href: "/product/course-matching", label: "Course Matching", description: "Check programme fit using marks" },
    { href: "/product/aps-calculator", label: "APS Calculator", description: "Understand and compare score methods" },
    { href: "/product?q=assistance", label: "Application practice", description: "Free fictional forms, test helpers and device support" },
    { href: "/product?q=sharing", label: "Review a plan together", description: "Share selected courses or receive a read-only copy" },
    { href: "/alerts", label: "Manage alerts", description: "Funding watches and in-app notifications" },
    { href: "/calendar", label: "Application calendar", description: "Plan dates, tasks and provider checklists" },
    { href: "/product/application-tracker", label: "Application Tracker", description: "Keep applications and tasks together" },
    { href: "/product/career-guidance", label: "Career Guidance", description: "Connect interests to study pathways" },
    { href: "/account/plan", label: "My plan", description: "See included features and access" },
    { href: "/dashboard", label: "Student Dashboard", description: "Open your personal planning workspace" },
  ] },
  { label: "Explore", href: "/explore", items: [
    { href: "/courses", label: "Courses", description: "Search published programmes, campuses and intakes" },
    { href: "/institutions", label: "Institutions", description: "Browse institutions and admission methods" },
    { href: "/product?goal=funding&q=affordability", label: "Study costs", description: "Build a free budget or compare funding and residence support" },
    { href: "/bursaries", label: "Funding & Bursaries", description: "Bursaries, scholarships, loans and residence support" },
    { href: "/careers", label: "Career Paths", description: "See qualifications, skills and workplaces" },
    { href: "/application-deadlines", label: "Application Deadlines", description: "Filter by provider, intake and date" },
  ] },
  { label: "Pricing", href: "/pricing" },
  { label: "Resources", href: "/resources", items: [
    { href: "/resources/study-pack", label: "Build a study pack", description: "Match papers and memos and print a checklist" },
    { href: "/resources?collection=past-papers", label: "Past Papers & Memos", description: "Browse school papers and institution access guides" },
    { href: "/resources?collection=prospectuses", label: "Prospectuses", description: "Find official university and college guides" },
    { href: "/resources?collection=funding", label: "Funding Resources", description: "Read official funding guides and application checklists" },
    { href: "/resources/sources", label: "Sources & Calculations", description: "Check the evidence behind Course Compass" },
    { href: "/guides", label: "Student Guides", description: "Plain-language planning resources" },
    { href: "/blog", label: "Blog", description: "Study, funding and career insights" },
    { href: "/faq", label: "Frequently Asked Questions", description: "Quick answers about Course Compass" },
    { href: "/application-deadlines", label: "Check application dates", description: "Public dates and official sources" },
    { href: "/aps-methods", label: "APS Resources", description: "Source-linked scoring methods" },
  ] },
  { label: "About", href: "/about", items: [
    { href: "/about", label: "About Course Compass", description: "Why the platform exists" },
    { href: "/about#mission", label: "Our Mission", description: "Clearer education choices for South Africa" },
    { href: "/partners", label: "Partners", description: "Work with schools and education organisations" },
    { href: "/contact", label: "Contact", description: "Reach the Course Compass team" },
  ] },
];

export function PublicHeaderClient({ signedInUser, signInHref }: { signedInUser: { displayName: string } | null; signInHref: string }) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroups, setMobileGroups] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const hovered = useRef<string | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const drawer = drawerRef.current;
    const returnFocus = opener.current;
    drawer?.querySelector<HTMLElement>("button, a, input, select")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
      if (event.key !== "Tab" || !drawer) return;
      const nodes = Array.from(drawer.querySelectorAll<HTMLElement>("button:not([disabled]), a, input, select"));
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => { returnFocus?.focus(); document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKeyDown); };
  }, [mobileOpen]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { setActiveMenu(null); setSearchOpen(false); } };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);

  const toggleMobileGroup = (label: string) => setMobileGroups((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label]);

  return <header className={`site-header public-site-header ${compact ? "is-compact" : ""}`}>
    <div className="nav-shell public-nav-shell">
      <Link prefetch={false} className="brand public-brand" href="/" aria-label="Course Compass home"><span className="brand-mark public-brand-mark" aria-hidden="true"><Compass size={25} /></span><span>Course<br />Compass</span></Link>
      <nav className="public-desktop-nav" aria-label="Primary navigation">
        {navigation.map((group) => group.items ? <div className="public-nav-group" key={group.label}
          onMouseEnter={() => { hovered.current = group.label; setActiveMenu(group.label); }}
          onMouseLeave={event => { hovered.current = null; if(!event.currentTarget.contains(document.activeElement))setActiveMenu(null); }}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setActiveMenu(null); }} onKeyDown={event => { if (event.key === "Escape") event.currentTarget.querySelector("button")?.focus(); }}>
          <button aria-expanded={activeMenu === group.label} aria-haspopup="true" onClick={event => {
            const fromHover = event.detail > 0 && hovered.current === group.label;
            hovered.current = null;
            setActiveMenu(activeMenu === group.label && !fromHover ? null : group.label);
          }} type="button">{group.label}<ChevronDown size={14} /></button>
          {activeMenu === group.label ? <div className="public-mega-menu" role="menu">
            <a className="public-mega-overview" role="menuitem" href={group.href} onClick={() => setActiveMenu(null)}><span>Explore {group.label}</span><strong>{group.href === "/product" ? "All tools" : "View overview"}</strong></a>
            <div>{group.items.map((item) => <a href={item.href} key={item.href} onClick={() => setActiveMenu(null)} role="menuitem"><strong>{item.label}</strong><span>{item.description}</span></a>)}</div>
          </div> : null}
        </div> : <a href={group.href} key={group.label}>{group.label}</a>)}
      </nav>
      <div className="public-nav-actions">
        <button className="public-icon-button" aria-expanded={searchOpen} aria-label="Search Course Compass" onClick={() => setSearchOpen((value) => !value)} type="button"><Search size={19} /></button>
        <label className="public-language"><Globe2 size={17} aria-hidden="true" /><span className="sr-only">Language</span><select aria-label="Language" defaultValue="en"><option value="en">English</option><option value="zu" disabled>isiZulu (coming soon)</option><option value="af" disabled>Afrikaans (coming soon)</option><option value="st" disabled>Sesotho (coming soon)</option></select><ChevronDown size={13} aria-hidden="true" /></label>
        {signedInUser ? <><a className="button public-login-button" href="/dashboard">Open Dashboard</a><a className="public-avatar" aria-label={`${signedInUser.displayName} profile`} href="/dashboard"><UserRound size={18} /></a></> : <><a className="button public-login-button" href={signInHref}>Log In</a><a className="button button-primary public-start-button" href="/signup">Get Started Free</a></>}
        <button ref={opener} className="public-menu-button" aria-expanded={mobileOpen} aria-label="Open navigation" onClick={() => setMobileOpen(true)} type="button"><Menu size={22} /></button>
      </div>
    </div>
    {searchOpen ? <div className="public-search-bar"><form action={signedInUser?"/search":"/courses"} method="get" role="search"><Search size={18} aria-hidden="true" /><input autoFocus name="q" placeholder={signedInUser?"Search courses, institutions, careers or bursaries…":"Search courses or institutions…"} aria-label="Search Course Compass" /><button className="button button-primary" type="submit">Search</button><button className="button button-secondary" type="submit" formAction="/resources">Search resources</button><button aria-label="Close search" className="public-search-close" onClick={() => setSearchOpen(false)} type="button"><X size={18} /></button></form></div> : null}
    {mobileOpen ? <><button className="public-drawer-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} /><div className="public-mobile-drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-label="Main navigation">
      <div className="public-drawer-header"><Link prefetch={false} className="brand public-brand" href="/" onClick={() => setMobileOpen(false)}><span className="brand-mark public-brand-mark"><Compass size={23} /></span><span>Course<br />Compass</span></Link><button aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={23} /></button></div>
      <form className="public-drawer-search" action={signedInUser?"/search":"/courses"} method="get"><Search size={18} /><input name="q" placeholder={signedInUser?"Search Course Compass":"Search courses or institutions"} aria-label="Search Course Compass" /></form>
      <nav aria-label="Mobile navigation">{navigation.map((group) => group.items ? <div className="public-mobile-group" key={group.label}><button aria-expanded={mobileGroups.includes(group.label)} onClick={() => toggleMobileGroup(group.label)} type="button"><span>{group.label}</span><ChevronDown size={17} /></button>{mobileGroups.includes(group.label) ? <div><a href={group.href} onClick={() => setMobileOpen(false)}>{group.href === "/product" ? "All tools" : "Overview"}</a>{group.items.map((item) => <a href={item.href} key={item.href} onClick={() => setMobileOpen(false)}>{item.label}</a>)}</div> : null}</div> : <a className="public-mobile-direct" href={group.href} key={group.label} onClick={() => setMobileOpen(false)}>{group.label}</a>)}</nav>
      <div className="public-drawer-actions">{signedInUser ? <a className="button button-primary" href="/dashboard">Open Dashboard</a> : <><a className="button button-primary" href="/signup">Get Started Free</a><a className="button public-login-button" href={signInHref}>Log In</a></>}<label><Globe2 size={17} />Language<select aria-label="Mobile language" defaultValue="en"><option value="en">English</option><option value="zu" disabled>isiZulu (coming soon)</option><option value="af" disabled>Afrikaans (coming soon)</option><option value="st" disabled>Sesotho (coming soon)</option></select></label></div>
    </div></> : null}
  </header>;
}
