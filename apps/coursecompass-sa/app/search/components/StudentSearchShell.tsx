"use client";
import {learnerStorage} from "@/lib/access/storage";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Bell, BookOpen, BriefcaseBusiness, Building2, CalendarDays, ChevronDown, Compass, FileText, Globe2, GraduationCap, HeartHandshake, LayoutDashboard, Menu, MessageSquare, Moon, PanelLeftClose, Search, Settings, Sparkles, Sun, Target, UserRound, UsersRound, X } from "lucide-react";
import { Button, Input, Tooltip } from "@/app/components/ui/dashboard-primitives";

const groups: Array<{ label: string; items: Array<{ label: string; icon: LucideIcon; href: string }> }> = [
  { label: "Discover", items: [
    { label: "Search", icon: Search, href: "/search" },
    { label: "Courses", icon: GraduationCap, href: "/courses" },
    { label: "Institutions", icon: Building2, href: "/institutions" },
    { label: "Compare APS", icon: Target, href: "/aps-calculator" },
  ] },
  { label: "Plan", items: [
    { label: "Applications", icon: FileText, href: "/dashboard" },
    { label: "Opportunities", icon: BriefcaseBusiness, href: "/bursaries" },
    { label: "Application dates", icon: CalendarDays, href: "/application-deadlines" },
    { label: "Manage alerts", icon: Bell, href: "/alerts" },
    { label: "Calendar", icon: CalendarDays, href: "/calendar" },
  ] },
  { label: "Connect", items: [
    { label: "Career guidance", icon: HeartHandshake, href: "/career-matcher" },
    { label: "About CourseCompass", icon: UsersRound, href: "/about" },
  ] },
  { label: "Grow", items: [
    { label: "Study hub", icon: BookOpen, href: "/guides/aps-calculator-south-africa" },
    { label: "Career hub", icon: Compass, href: "/careers" },
    { label: "My profile", icon: UserRound, href: "/dashboard" },
  ] },
];

interface StudentSearchShellProps {
  signedInUser: { displayName: string; email: string; role: string };
  children: ReactNode;
  activeHref?: string;
  greetingTitle?: string;
  greetingDescription?: string;
  showGlobalSearch?: boolean;
  showStudentActions?: boolean;
}

export function StudentSearchShell({ signedInUser, children, activeHref = "/search", greetingTitle = "Search your study options", greetingDescription, showGlobalSearch = false, showStudentActions = false }: StudentSearchShellProps) {
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const firstName = signedInUser.displayName.split(" ")[0] || "Student";

  useEffect(() => {
    const timer = window.setTimeout(() => setDark(learnerStorage().getItem("cc-theme") === "dark"), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function toggleTheme() { setDark((current) => { learnerStorage().setItem("cc-theme", current ? "light" : "dark"); return !current; }); }

  return <div className={`cc-dashboard search-dashboard ${dark ? "cc-dark" : ""} ${sidebarCollapsed ? "cc-sidebar-collapsed" : ""}`}>
    {mobileOpen ? <button className="cc-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} /> : null}
    <aside className={`cc-sidebar ${mobileOpen ? "is-open" : ""}`}>
      <div className="cc-logo"><span className="cc-logo-mark"><Compass size={23} /></span><span className="cc-logo-copy">Course<br />Compass</span><Button variant="ghost" className="cc-sidebar-close" aria-label="Close sidebar" onClick={() => setMobileOpen(false)}><X size={20} /></Button></div>
      <nav className="cc-nav" aria-label="Student dashboard navigation">
        <Link className="cc-nav-item" href="/dashboard"><LayoutDashboard size={19} /><span>Dashboard</span></Link>
        {groups.map((group) => <details className="cc-nav-group" open key={group.label}>
          <summary><span>{group.label}</span><ChevronDown size={15} /></summary>
          <div>{group.items.map((item) => <Link aria-current={item.href === activeHref ? "page" : undefined} className={`cc-nav-item ${item.href === activeHref ? "is-active" : ""}`} href={item.href} key={item.label} onClick={() => setMobileOpen(false)} title={item.label}><item.icon size={18} /><span>{item.label}</span></Link>)}</div>
        </details>)}
        <details className="cc-nav-group" open><summary><span>More</span><ChevronDown size={15} /></summary><div><Link className="cc-nav-item" href="/dashboard"><Settings size={18} /><span>Settings</span></Link></div></details>
      </nav>
      <div className="cc-sidebar-bottom"><div className="cc-upgrade"><Sparkles size={20} /><strong>Build a stronger shortlist</strong><span>Save searches, compare APS requirements and track opportunities.</span><Link href="/career-matcher">Start a new match</Link></div><button className="cc-collapse" onClick={() => setSidebarCollapsed((value) => !value)}><PanelLeftClose size={18} /><span>Collapse menu</span></button></div>
    </aside>

    <div className="cc-main-shell">
      <header className={`cc-topbar ${showGlobalSearch ? "courses-topbar" : "search-topbar"}`}>
        <div className="cc-greeting"><Button variant="ghost" className="cc-mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={22} /></Button><div><h1>{greetingTitle}</h1><p>{greetingDescription ?? `Welcome, ${firstName}. Find courses and compare institutions, APS requirements and opportunities.`}</p></div></div>
        {showGlobalSearch ? <form className="cc-global-search" action="/courses" method="get" role="search" onSubmit={(event) => { if(!signedInUser.email) return; event.preventDefault(); router.push(globalQuery.trim() ? `/search?q=${encodeURIComponent(globalQuery.trim())}` : "/search"); }}><Search size={18} /><Input name="q" aria-label="Search Course Compass" placeholder="Search courses, schools, topics..." value={globalQuery} onChange={(event) => setGlobalQuery(event.target.value)} />{globalQuery ? <button type="button" aria-label="Clear global search" onClick={() => setGlobalQuery("")}><X size={16} /></button> : null}</form> : null}
        <div className="cc-header-actions"><Tooltip label={dark ? "Use light mode" : "Use dark mode"}><Button variant="ghost" aria-label="Toggle dark mode" onClick={toggleTheme}>{dark ? <Sun size={19} /> : <Moon size={19} />}</Button></Tooltip><details className="search-profile-menu"><summary className="cc-profile"><span>{firstName.charAt(0)}{signedInUser.displayName.split(" ")[1]?.charAt(0) ?? ""}</span><div><strong>{signedInUser.displayName}</strong><small>{signedInUser.email ? "Student" : "Guest student"}</small></div><ChevronDown size={15} /></summary><div><Link href="/dashboard">My dashboard</Link>{signedInUser.email ? <Link href="/signout-with-chatgpt?return_to=%2F">Sign out</Link> : <Link href="/signin-with-chatgpt?return_to=%2Fcourses">Sign in to save</Link>}</div></details></div>
      </header>
      <div className="cc-content search-content">{children}</div>
    </div>
  </div>;
}
