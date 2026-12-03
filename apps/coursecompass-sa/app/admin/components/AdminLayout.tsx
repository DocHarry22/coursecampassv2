"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Bell, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  Menu, MessageSquare, Moon, PanelLeftClose, PanelLeftOpen, Search, Settings, Sun, X,
} from "lucide-react";
import { Tooltip } from "@mui/material";
import type { AdminPermission } from "@/lib/admin-permissions";
import { DashboardSwitcher } from "@/app/components/DashboardSwitcher";
import { adminNavigation, navItemForPath } from "../admin-navigation";
import { useAdminData, useDebouncedValue } from "./admin-client";

export interface AdminActor { displayName: string; email: string; role: string; roleLabel: string; institutionId: string | null; permissions: AdminPermission[] }
interface SearchItem { id: string; type: string; title: string; subtitle: string }
interface SearchGroup { label: string; items: SearchItem[] }

export function adminSearchItemPath(item: SearchItem) {
  if (item.type === "user") return `/admin/users/${item.id}`;
  if (item.type.includes("report")) return "/admin/community/reports";
  const baseByType: Record<string, string> = {
    institution: "/admin/content/institutions", programme: "/admin/content/courses",
    qualification: "/admin/content/qualifications", faculty: "/admin/content/faculties",
    campus: "/admin/content/campuses", career: "/admin/content/careers", resource: "/admin/content/resources",
    bursary: "/admin/opportunities/bursaries", scholarship: "/admin/opportunities/scholarships",
    internship: "/admin/opportunities/internships", learnership: "/admin/opportunities/learnerships",
    graduate_programme: "/admin/opportunities/graduate-programmes", job: "/admin/opportunities/jobs",
    deadline: "/admin/deadlines",
  };
  const base = baseByType[item.type];
  return base ? `${base}/${item.id}` : `/admin/data/verification?record=${encodeURIComponent(item.id)}`;
}

export function AdminLayout({ actor, children }: { actor: AdminActor; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [query, setQuery] = useState("");
  const [searchIndex, setSearchIndex] = useState(-1);
  const debouncedQuery = useDebouncedValue(query, 250);
  const searchUrl = debouncedQuery.length >= 2 ? `/api/admin/dashboard/search?q=${encodeURIComponent(debouncedQuery)}` : null;
  const search = useAdminData<{ groups: SearchGroup[] }>(searchUrl, 5_000);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCollapsed(window.localStorage.getItem("cc-admin-sidebar") === "collapsed");
      setDark(window.localStorage.getItem("cc-admin-theme") === "dark");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const visibleGroups = useMemo(() => adminNavigation.map((group) => ({ ...group, items: group.items.filter((item) => actor.permissions.includes(item.permission)) })).filter((group) => group.items.length), [actor.permissions]);
  const searchItems = search.data?.groups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label }))) ?? [];
  const active = navItemForPath(pathname);
  const title = pathname === "/admin" ? "Admin Dashboard" : active?.label ?? "Administration";
  const initials = actor.displayName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  function toggleCollapsed() {
    setCollapsed((value) => { const next = !value; window.localStorage.setItem("cc-admin-sidebar", next ? "collapsed" : "expanded"); return next; });
  }

  function toggleDark() {
    setDark((value) => { const next = !value; window.localStorage.setItem("cc-admin-theme", next ? "dark" : "light"); return next; });
  }

  function openSearchItem(item: SearchItem) {
    router.push(adminSearchItemPath(item));
    setQuery("");
  }

  return <div className={`cc-admin-app cc-admin-portal ${collapsed ? "is-collapsed" : ""} ${dark ? "is-dark" : ""}`}>
    {mobileOpen ? <button aria-label="Close navigation overlay" className="cc-admin-overlay" onClick={() => setMobileOpen(false)} type="button" /> : null}
    <aside className={`cc-admin-sidebar ${mobileOpen ? "is-open" : ""}`}>
      <div className="cc-admin-brand-row"><Link className="cc-admin-brand" href="/" aria-label="CourseCompass home"><span className="cc-admin-compass" aria-hidden="true"><i /><b /></span><span>Course<br />Compass</span></Link><button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="cc-admin-sidebar-toggle" onClick={toggleCollapsed} type="button">{collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button><button aria-label="Close menu" className="cc-admin-mobile-close" onClick={() => setMobileOpen(false)} type="button"><X size={20} /></button></div>
      <nav className="cc-admin-nav" aria-label="Administration navigation">{visibleGroups.map((group) => <details key={group.label || "dashboard"} open><summary className={group.label ? "" : "is-hidden"}><span>{group.label}</span><ChevronDown size={13} /></summary><div>{group.items.map((item) => { const Icon = item.icon; const hrefPath = item.href.split("?")[0]; const current = pathname === hrefPath || (hrefPath !== "/admin" && pathname.startsWith(`${hrefPath}/`)); return <Tooltip key={item.href} placement="right" title={collapsed ? item.label : ""}><Link aria-current={current ? "page" : undefined} aria-label={item.label} className={current ? "is-active" : ""} href={item.href} onClick={() => setMobileOpen(false)}><Icon size={18} /><span>{item.label}</span><ChevronRight size={13} /></Link></Tooltip>; })}</div></details>)}</nav>
      <div className="cc-admin-system-status"><i /><span><small>System tools</small><strong>Health, jobs and logs</strong><Link href="/admin/system">Open system overview</Link></span></div>
    </aside>
    <div className="cc-admin-main">
      <header className="cc-admin-topbar">
        <div className="cc-admin-page-title"><button aria-label="Open menu" onClick={() => setMobileOpen(true)} type="button"><Menu size={22} /></button><div><nav aria-label="Breadcrumb" className="cc-admin-breadcrumb"><Link href="/admin">Admin</Link>{pathname !== "/admin" ? <><ChevronRight size={11} /><span>{title}</span></> : null}</nav><h1>{title}</h1><p>{pathname === "/admin" ? "Manage platform data, approvals, users, and system activity." : `Manage ${title.toLowerCase()} across CourseCompass.`}</p></div></div>
        <div className="cc-admin-search-wrap"><label className="cc-admin-search"><Search size={17} /><input aria-activedescendant={searchIndex >= 0 ? `admin-search-option-${searchIndex}` : undefined} aria-autocomplete="list" aria-controls="admin-search-results" aria-expanded={query.length >= 2} aria-label="Search all administrator records" onChange={(event) => { setQuery(event.target.value); setSearchIndex(-1); }} onKeyDown={(event) => { if (event.key === "ArrowDown") { event.preventDefault(); setSearchIndex((value) => Math.min(searchItems.length - 1, value + 1)); } else if (event.key === "ArrowUp") { event.preventDefault(); setSearchIndex((value) => Math.max(0, value - 1)); } else if (event.key === "Enter" && searchIndex >= 0) { event.preventDefault(); openSearchItem(searchItems[searchIndex]); } else if (event.key === "Escape") setQuery(""); }} placeholder="Search users, institutions, courses, opportunities…" role="combobox" value={query} />{query ? <button aria-label="Clear search" onClick={() => setQuery("")} type="button"><X size={15} /></button> : null}</label>{query.length >= 2 ? <div className="cc-admin-search-results" id="admin-search-results" role="listbox">{search.loading ? <span className="cc-admin-search-note">Searching…</span> : searchItems.length ? search.data?.groups.map((group) => <div key={group.label}><strong>{group.label}</strong>{group.items.map((item) => { const index = searchItems.findIndex((result) => result.id === item.id && result.type === item.type); return <button aria-selected={searchIndex === index} id={`admin-search-option-${index}`} key={`${item.type}-${item.id}`} onClick={() => openSearchItem(item)} role="option" type="button"><span><b>{item.title}</b><small>{item.subtitle}</small></span><ChevronRight size={14} /></button>; })}</div>) : <span className="cc-admin-search-note">No matching administrator records.</span>}</div> : null}</div>
        <div className="cc-admin-top-actions"><DashboardSwitcher canAccessAdmin compact /><Tooltip title={dark ? "Use light theme" : "Use dark theme"}><button aria-label="Toggle colour theme" onClick={toggleDark} type="button">{dark ? <Sun size={18} /> : <Moon size={18} />}</button></Tooltip><Tooltip title="System notifications"><Link aria-label="System notifications" className="cc-admin-notification" href="/admin/system"><Bell size={19} /></Link></Tooltip><Tooltip title="Support messages"><Link aria-label="Support messages" className="cc-admin-notification" href="/admin/support"><MessageSquare size={19} /></Link></Tooltip><details className="cc-admin-profile-menu"><summary className="cc-admin-profile"><span>{initials}</span><span><strong>{actor.displayName}</strong><small>{actor.roleLabel}</small></span><ChevronDown size={14} /></summary><div><span>{actor.email}</span><Link href="/dashboard"><ChevronLeft size={14} /> Student dashboard</Link><Link href="/admin/system/settings"><Settings size={14} /> Preferences</Link><Link href="/signout-with-chatgpt?return_to=%2F">Sign out</Link></div></details></div>
      </header>
      <div className="cc-admin-content" id="admin-content">{children}</div>
      <footer className="cc-admin-footer"><span>© {new Date().getFullYear()} CourseCompass. Administrator activity is audited.</span><span><Link href="/privacy">Privacy</Link><i /><Link href="/terms">Terms</Link><i /><Link href="/admin/support"><CircleHelp size={12} /> Help</Link></span></footer>
    </div>
  </div>;
}
