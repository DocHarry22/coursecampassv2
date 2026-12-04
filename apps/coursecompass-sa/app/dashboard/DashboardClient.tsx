"use client";
import { GuidedApplications } from "@/app/components/applications/GuidedApplications";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Award, Bell, BookOpen, BriefcaseBusiness, Building2, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign, Compass, FileText,
  Globe2, GraduationCap, HeartHandshake, LayoutDashboard, MapPin, Menu,
  Moon, PanelLeftClose, Search,
  Settings, Sparkles, Sun, Target, UserRound, UsersRound, X, Zap,
} from "lucide-react";
import { programmes as legacyProgrammes, institutions } from "@/lib/coursecompass";
import { Badge, Button, Card, Input, Tooltip } from "@/app/components/ui/dashboard-primitives";
import { DashboardSwitcher } from "@/app/components/DashboardSwitcher";

type View = "overview" | "profiles" | "saved" | "applications" | "opportunities" | "calendar" | "account";
interface FavouriteRecord { id: string; itemType: "programme" | "career"; itemId: string; createdAt: string }
interface ApplicationRecord { id: string; institutionId: string; programmeId: string; status: string; updatedAt: string }
interface ProfileRecord { id: string; label: string; grade: string; examStage: string; subjects: Array<{ mark: number }>; updatedAt: string }
interface DashboardData {
  catalogue?: { id: string; name: string; institutionId: string; slug: string }[]; user: { displayName: string; email: string; role: string; createdAt: string }; profiles: ProfileRecord[]; favourites: FavouriteRecord[]; applications: ApplicationRecord[] }
interface ApiEnvelope<T> { ok: boolean; data?: T; error?: { message?: string } }

const courseRows = [
  { title: "BSc Computer Science", school: "University of Cape Town", tag: "Popular", type: "Degree", score: "Explore", icon: "CS", tone: "blue", href: "/search?q=BSc+Computer+Science" },
  { title: "BEng Electrical Engineering", school: "University of Pretoria", tag: "Engineering", type: "Degree", score: "Explore", icon: "EE", tone: "purple", href: "/search?q=Electrical+Engineering" },
  { title: "Diploma in ICT", school: "Cape Peninsula University of Technology", tag: "Diploma", type: "Diploma", score: "Explore", icon: "IT", tone: "green", href: "/search?q=Diploma+ICT" },
  { title: "NC(V) Engineering Studies", school: "Public TVET colleges", tag: "TVET route", type: "TVET", score: "Explore", icon: "TV", tone: "orange", href: "/programmes" },
];

// No sample funding windows, events or tasks are attached to a real account.
const opportunityRows: Array<{ title: string; org: string; value: string; deadline: string; kind: string; icon: LucideIcon; href: string }> = [];
const tasks: Array<{ id: number; title: string; due: string; priority: "High" | "Medium" | "Low" }> = [];
const events: Array<{ date: string; month: string; day: string; title: string; meta: string }> = [];

const calendarDownload = `data:text/calendar;charset=utf-8,${encodeURIComponent([
  "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CourseCompass SA//Student plan//EN", "CALSCALE:GREGORIAN",
  ...events.flatMap((event) => ["BEGIN:VEVENT", `UID:${event.date}-${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}@coursecompass.co.za`, `DTSTART;VALUE=DATE:${event.date.replaceAll("-", "")}`, `SUMMARY:${event.title}`, `DESCRIPTION:${event.meta}`, "END:VEVENT"]),
  "END:VCALENDAR",
].join("\r\n"))}`;

function localDateKey(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const navGroups: Array<{ label: string; items: Array<{ label: string; icon: LucideIcon; view?: View; href?: string }> }> = [
  { label: "Discover", items: [
    { label: "Search", icon: Search, href: "/search" },
    { label: "Courses", icon: GraduationCap, href: "/courses" },
    { label: "Saved courses", icon: GraduationCap, view: "saved" },
    { label: "Institutions", icon: Building2, href: "/institutions" },
    { label: "Compare APS", icon: Target, href: "/aps-calculator" },
  ] },
  { label: "Plan", items: [
    { label: "Application profile", icon: UserRound, href: "/application-profile" },
    { label: "Funding directory", icon: CircleDollarSign, href: "/bursaries" },
    { label: "Funding applications", icon: HeartHandshake, href: "/funding/tracker" },
    { label: "Funding gap", icon: CircleDollarSign, href: "/funding/plan" },
    { label: "Applications", icon: FileText, view: "applications" },
    { label: "Opportunities", icon: BriefcaseBusiness, view: "opportunities" },
    { label: "Calendar", icon: CalendarDays, view: "calendar" },
  ] },
  { label: "Connect", items: [
    { label: "Career guidance", icon: HeartHandshake, href: "/career-matcher" },
    { label: "About CourseCompass", icon: UsersRound, href: "/about" },
  ] },
  { label: "Grow", items: [
    { label: "Study hub", icon: BookOpen, href: "/guides/aps-calculator-south-africa" },
    { label: "Career hub", icon: Compass, href: "/careers" },
    { label: "Academic profiles", icon: UserRound, view: "profiles" },
  ] },
];

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = await response.json() as ApiEnvelope<T>;
  if (!response.ok || !body.ok || body.data === undefined) throw new Error(body.error?.message ?? "That action could not be completed.");
  return body.data;
}

function PanelTitle({ icon: Icon, title, action }: { icon?: LucideIcon; title: string; action?: React.ReactNode }) {
  return <div className="cc-panel-title"><div>{Icon ? <span className="cc-panel-icon"><Icon size={18} /></span> : null}<h2>{title}</h2></div>{action}</div>;
}

function EmptyState({ text }: { text: string }) {
  return <div className="cc-empty"><Search size={25} /><strong>No results found</strong><span>{text}</span></div>;
}

export function DashboardClient({ signedInUser }: { signedInUser: { displayName: string; email: string; role: string; adminRole?: string | null } }) {
  const router = useRouter();
  const [view, setView] = useState<View>("overview");
  const [data, setData] = useState<DashboardData | null>(null);
  const programmes = data?.catalogue ?? [];
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [language, setLanguage] = useState("en");
  const [query, setQuery] = useState("");
  const [courseType, setCourseType] = useState("All");
  const [opportunityType, setOpportunityType] = useState("All");
  const [checkedTasks, setCheckedTasks] = useState<number[]>([]);
  const [selectedProvince, setSelectedProvince] = useState("Gauteng");
  const [newFavourite, setNewFavourite] = useState("");
  const [newApplication, setNewApplication] = useState("");

  const loadDashboard = useCallback(async () => {
    try { const result = await apiRequest<DashboardData>("/api/v1/me"); setData(result); setNewFavourite((id) => id || result.catalogue?.[0]?.id || ""); setNewApplication((id) => id || result.catalogue?.[0]?.id || ""); setError(""); }
    catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Your private records could not be loaded."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
      setDark(window.localStorage.getItem("cc-theme") === "dark");
      const savedLanguage = window.localStorage.getItem("cc-language");
      if (savedLanguage && ["en", "zu", "af", "st"].includes(savedLanguage)) {
        setLanguage(savedLanguage);
        document.documentElement.lang = savedLanguage;
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 2600); return () => window.clearTimeout(timer); }, [toast]);

  const filteredCourses = useMemo(() => (data?.catalogue ?? []).map((item) => ({ title: item.name, school: "North-West University", tag: "Source checked", type: "Degree", score: "Compare", icon: "NWU", tone: "blue", href: `/courses/${item.id}` })).filter((row) => (courseType === "All" || row.type === courseType) && `${row.title} ${row.school}`.toLowerCase().includes(query.toLowerCase())), [courseType, query, data?.catalogue]);
  const filteredOpportunities = useMemo(() => opportunityRows.filter((row) => (opportunityType === "All" || row.kind === opportunityType) && `${row.title} ${row.org}`.toLowerCase().includes(query.toLowerCase())), [opportunityType, query]);
  const firstName = signedInUser.displayName.split(" ")[0] || "Student";

  function navigate(next: View) { setView(next); setMobileOpen(false); setQuery(""); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function toggleTheme() { setDark((current) => { window.localStorage.setItem("cc-theme", current ? "light" : "dark"); return !current; }); }
  function changeLanguage(nextLanguage: string) {
    setLanguage(nextLanguage);
    window.localStorage.setItem("cc-language", nextLanguage);
    document.documentElement.lang = nextLanguage;
  }
  function toggleTask(id: number) { setCheckedTasks((current) => current.includes(id) ? current.filter((task) => task !== id) : [...current, id]); }

  async function addFavourite() {
    try { await apiRequest("/api/v1/me/favourites", { method: "POST", body: JSON.stringify({ itemType: "programme", itemId: newFavourite }) }); setToast("Programme saved to your shortlist"); await loadDashboard(); }
    catch (requestError) { setToast(requestError instanceof Error ? requestError.message : "Could not save programme"); }
  }

  async function addApplication() {
    const programme = programmes.find((item) => item.id === newApplication); if (!programme) return;
    try { await apiRequest("/api/v1/me/applications", { method: "POST", body: JSON.stringify({ institutionId: programme.institutionId, programmeId: programme.id, status: "considering" }) }); setToast("Added to application tracker"); await loadDashboard(); }
    catch (requestError) { setToast(requestError instanceof Error ? requestError.message : "Could not add application"); }
  }

  return <div className={`cc-dashboard ${dark ? "cc-dark" : ""} ${sidebarCollapsed ? "cc-sidebar-collapsed" : ""}`}>
    {mobileOpen ? <button className="cc-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} /> : null}
    <aside className={`cc-sidebar ${mobileOpen ? "is-open" : ""}`}>
      <div className="cc-logo"><span className="cc-logo-mark"><Compass size={23} /></span><span className="cc-logo-copy">Course<br />Compass</span><Button variant="ghost" className="cc-sidebar-close" aria-label="Close sidebar" onClick={() => setMobileOpen(false)}><X size={20} /></Button></div>
      <nav className="cc-nav" aria-label="Dashboard navigation">
        <button className={`cc-nav-item ${view === "overview" ? "is-active" : ""}`} onClick={() => navigate("overview")}><LayoutDashboard size={19} /><span>Dashboard</span></button>
        {navGroups.map((group) => <details className="cc-nav-group" open key={group.label}>
          <summary><span>{group.label}</span><ChevronDown size={15} /></summary>
          <div>{group.items.map((item) => item.href ? <Link className="cc-nav-item" href={item.href} key={item.label} title={item.label}><item.icon size={18} /><span>{item.label}</span></Link> : <button className={`cc-nav-item ${item.view === view ? "is-active" : ""}`} key={item.label} onClick={() => navigate(item.view!)} title={item.label}><item.icon size={18} /><span>{item.label}</span></button>)}</div>
        </details>)}
        <details className="cc-nav-group" open><summary><span>More</span><ChevronDown size={15} /></summary><div><button className={`cc-nav-item ${view === "account" ? "is-active" : ""}`} onClick={() => navigate("account")}><Settings size={18} /><span>Settings</span></button></div></details>
      </nav>
      <div className="cc-sidebar-bottom"><div className="cc-upgrade"><Sparkles size={20} /><strong>Unlock your next step</strong><span>Explore verified matches and smarter planning tools.</span><Link href="/career-matcher">Start a new match</Link></div><button className="cc-collapse" onClick={() => setSidebarCollapsed((value) => !value)}><PanelLeftClose size={18} /><span>Collapse menu</span></button></div>
    </aside>

    <div className="cc-main-shell">
      <header className="cc-topbar">
        <div className="cc-greeting"><Button variant="ghost" className="cc-mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={22} /></Button><div><h1>{view === "overview" ? `Welcome, ${firstName}!` : view.replace(/\b\w/g, (letter) => letter.toUpperCase())}</h1><p>{view === "overview" ? "Here’s your study and opportunity overview." : "Manage your Course Compass journey."}</p></div></div>
        <form className="cc-global-search" onSubmit={(event) => { event.preventDefault(); router.push(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search"); }} role="search"><Search size={18} /><Input aria-label="Search CourseCompass" placeholder="Search courses, institutions, opportunities…" value={query} onChange={(event) => setQuery(event.target.value)} />{query ? <button aria-label="Clear search" onClick={() => setQuery("")} type="button"><X size={16} /></button> : null}</form>
        <div className="cc-header-actions"><DashboardSwitcher canAccessAdmin={Boolean(signedInUser.adminRole)} compact /><label className="cc-language"><Globe2 aria-hidden="true" size={17} /><span className="sr-only">Language</span><select aria-label="Language" onChange={(event) => changeLanguage(event.target.value)} value={language}><option value="en">English</option><option value="zu">isiZulu</option><option value="af">Afrikaans</option><option value="st">Sesotho</option></select></label><Tooltip label={dark ? "Use light mode" : "Use dark mode"}><Button variant="ghost" aria-label="Toggle dark mode" onClick={toggleTheme}>{dark ? <Sun size={19} /> : <Moon size={19} />}</Button></Tooltip><Tooltip label="Open application tracker"><Button variant="ghost" aria-label="Open application tracker" onClick={() => navigate("applications")}><Bell size={19} /></Button></Tooltip><button className="cc-profile" onClick={() => navigate("account")}><span>{firstName.charAt(0)}{signedInUser.displayName.split(" ")[1]?.charAt(0) ?? ""}</span><div><strong>{signedInUser.displayName}</strong><small>Student</small></div><ChevronRight size={15} /></button></div>
      </header>

      <div className="cc-content">
        {error ? <div className="cc-alert" role="alert">{error}</div> : null}
        {loading ? <div className="cc-loading" role="status"><span /><span /><span /><p>Preparing your dashboard…</p></div> : null}
        {!loading && view === "overview" ? <Overview data={data} query={query} filteredCourses={filteredCourses} filteredOpportunities={filteredOpportunities} courseType={courseType} setCourseType={setCourseType} opportunityType={opportunityType} setOpportunityType={setOpportunityType} checkedTasks={checkedTasks} toggleTask={toggleTask} selectedProvince={selectedProvince} setSelectedProvince={setSelectedProvince} navigate={navigate} /> : null}
        {!loading && view === "opportunities" ? <Directory title="Funding & work opportunities" description="Bursaries, scholarships, learnerships and internships selected for South African students." rows={filteredOpportunities} filter={opportunityType} setFilter={setOpportunityType} /> : null}
        {!loading && view === "calendar" ? <CalendarView checkedTasks={checkedTasks} toggleTask={toggleTask} /> : null}
        {!loading && view === "profiles" ? <ProfilesView data={data} /> : null}
        {!loading && view === "saved" ? <SavedView data={data} value={newFavourite} setValue={setNewFavourite} onAdd={addFavourite} /> : null}
        {!loading && view === "applications" ? <ApplicationsView data={data} value={newApplication} setValue={setNewApplication} onAdd={addApplication} /> : null}
        {!loading && view === "account" ? <AccountView data={data} signedInUser={signedInUser} /> : null}
      </div>
    </div>
    {toast ? <div className="cc-toast" role="status"><Check size={17} />{toast}</div> : null}
  </div>;
}

function Overview({ data, query, filteredCourses, filteredOpportunities, courseType, setCourseType, opportunityType, setOpportunityType, checkedTasks, toggleTask, selectedProvince, setSelectedProvince, navigate }: { data: DashboardData | null; query: string; filteredCourses: typeof courseRows; filteredOpportunities: typeof opportunityRows; courseType: string; setCourseType: (value: string) => void; opportunityType: string; setOpportunityType: (value: string) => void; checkedTasks: number[]; toggleTask: (id: number) => void; selectedProvince: string; setSelectedProvince: (value: string) => void; navigate: (view: View) => void }) {
  const summaries = [
    { label: "Saved choices", value: data?.favourites.length ?? 0, sub: "Programmes & careers", icon: GraduationCap, tone: "blue", delta: "Live" },
    { label: "Profiles", value: data?.profiles.length ?? 0, sub: "Academic profiles", icon: UserRound, tone: "green", delta: "Live" },
    { label: "Applications", value: data?.applications.length ?? 0, sub: "Tracked choices", icon: FileText, tone: "hero", delta: "Live" },
    { label: "Tasks", value: tasks.length - checkedTasks.length, sub: "Still to complete", icon: Check, tone: "purple", delta: `${checkedTasks.length} done` },
    { label: "Opportunities", value: opportunityRows.length, sub: "Featured now", icon: BriefcaseBusiness, tone: "orange", delta: "Browse" },
  ];
  return <>
    <section className="cc-summary-grid" aria-label="Summary">
      {summaries.map((item) => <Card className={`cc-summary cc-summary-${item.tone}`} key={item.label}><span className="cc-summary-icon"><item.icon size={25} /></span><div><span>{item.label}</span><strong>{item.value}</strong><small>{item.sub}</small></div><Badge tone={item.tone === "hero" ? "blue" : item.tone as "blue" | "green" | "orange" | "purple"}>{item.delta}</Badge>{item.tone === "hero" ? <span className="cc-sparkline">⌁╱╲╱⌁╱</span> : null}</Card>)}
    </section>
    <section className="cc-dashboard-grid cc-dashboard-grid-top">
      <Card className="cc-progress-card"><PanelTitle title="Academic progress" icon={Target} action={<select aria-label="Progress period"><option>This term</option><option>This year</option></select>} /><div className="cc-progress-body"><div className="cc-progress-ring" style={{ "--progress": "68%" } as React.CSSProperties}><strong>68%</strong><span>Overall progress</span></div><div className="cc-subjects">{[["Mathematics",75,"blue"],["Physical Sciences",62,"green"],["English HL",80,"purple"],["Life Sciences",55,"orange"]].map(([name, value, tone]) => <div className="cc-subject" key={name}><div><span>{name}</span><strong>{value}%</strong></div><div className="cc-bar"><i className={`cc-bar-${tone}`} style={{ width: `${value}%` }} /></div></div>)}</div></div></Card>
      <Card><PanelTitle title="Application checklist" icon={FileText} action={<button onClick={() => navigate("calendar")}>View all</button>} /><div className="cc-task-list">{!tasks.length ? <p>Your application records contain your document checklist. No tasks have been scheduled.</p> : null}{tasks.map((task) => <label className={checkedTasks.includes(task.id) ? "is-done" : ""} key={task.id}><input checked={checkedTasks.includes(task.id)} onChange={() => toggleTask(task.id)} type="checkbox" /><span className="cc-check">{checkedTasks.includes(task.id) ? <Check size={13} /> : null}</span><span><strong>{task.title}</strong><small>{task.due}</small></span><Badge tone={task.priority === "High" ? "red" : task.priority === "Medium" ? "orange" : "green"}>{task.priority}</Badge></label>)}</div></Card>
      <Card><PanelTitle title="Verified events" icon={CalendarDays} action={<button onClick={() => navigate("calendar")}>View calendar</button>} /><div className="cc-event-list">{!events.length ? <p>No verified upcoming events are attached to this account.</p> : null}{events.map((event) => <button key={event.title} onClick={() => navigate("calendar")}><span className="cc-event-date"><small>{event.month}</small><strong>{event.day}</strong></span><span><strong>{event.title}</strong><small>{event.meta}</small></span><ChevronRight size={18} /></button>)}</div></Card>
    </section>
    <section className="cc-dashboard-grid cc-dashboard-grid-bottom">
      <Card><PanelTitle title="Popular study options" icon={GraduationCap} action={<Link href="/search">Search all</Link>} /><div className="cc-filter-row">{["All","Degree","Diploma","TVET"].map((type) => <button className={courseType === type ? "is-active" : ""} key={type} onClick={() => setCourseType(type)}>{type}</button>)}</div>{filteredCourses.length ? <div className="cc-course-list">{filteredCourses.map((course) => <Link href={course.href} key={course.title}><span className={`cc-course-avatar cc-tone-${course.tone}`}>{course.icon}</span><span><strong>{course.title}</strong><small>{course.school}</small></span><Badge tone={course.tone as "blue" | "green" | "orange" | "purple"}>{course.tag}</Badge><span className="cc-match">{course.score}</span></Link>)}</div> : <EmptyState text={query ? `Try a broader search than “${query}”.` : "Choose another course type."} />}</Card>
      <Card><PanelTitle title="Featured opportunities" icon={Award} action={<button onClick={() => navigate("opportunities")}>View all</button>} /><div className="cc-filter-row">{["All","Bursary","Scholarship","Learnership","Internship"].map((type) => <button className={opportunityType === type ? "is-active" : ""} key={type} onClick={() => setOpportunityType(type)}>{type}</button>)}</div>{filteredOpportunities.length ? <div className="cc-opportunity-list">{filteredOpportunities.map((item) => <Link href={item.href} key={item.title}><span><item.icon size={19} /></span><span><strong>{item.title}</strong><small>{item.org} · {item.kind}</small></span><span><strong>{item.value}</strong><small>{item.deadline}</small></span></Link>)}</div> : <EmptyState text="Clear the search or choose another opportunity type." />}</Card>
      <Card className="cc-map-card"><PanelTitle title="Institution distribution" icon={MapPin} action={<Link href="/institutions">View schools</Link>} /><div className="cc-map"><div className="cc-sa-shape"><button className="pin pin-gp" aria-label="Gauteng: 12 institutions" onClick={() => setSelectedProvince("Gauteng")}><span /></button><button className="pin pin-wc" aria-label="Western Cape: 8 institutions" onClick={() => setSelectedProvince("Western Cape")}><span /></button><button className="pin pin-kzn" aria-label="KwaZulu-Natal: 9 institutions" onClick={() => setSelectedProvince("KwaZulu-Natal")}><span /></button><button className="pin pin-ec" aria-label="Eastern Cape: 6 institutions" onClick={() => setSelectedProvince("Eastern Cape")}><span /></button></div><div className="cc-map-stat"><span>Selected province</span><strong>{selectedProvince}</strong><small>{selectedProvince === "Gauteng" ? "12" : selectedProvince === "KwaZulu-Natal" ? "9" : selectedProvince === "Western Cape" ? "8" : "6"} public institutions</small></div></div><div className="cc-map-legend"><span><i className="lg-dark" />10+ institutions</span><span><i className="lg-mid" />5–9 institutions</span><span><i className="lg-light" />1–4 institutions</span></div></Card>
    </section>
    <Card className="cc-quick-card"><PanelTitle title="Quick actions" icon={Zap} /><div className="cc-quick-grid">{[
      [Search,"Search courses","/search","blue"],[Target,"Compare APS","/aps-calculator","purple"],[CircleDollarSign,"Find bursaries","/bursaries","green"],[CalendarDays,"Application dates","/application-deadlines","green"],[BriefcaseBusiness,"Explore careers","/careers","orange"],[Building2,"Explore institutions","/institutions","blue"],
    ].map(([Icon,label,href,tone]) => <Link href={href as string} key={label as string}><span className={`cc-tone-${tone}`}><Icon size={20} /></span>{label as string}<ChevronRight size={16} /></Link>)}</div></Card>
  </>;
}

function Directory({ title, description, rows, filter, setFilter }: { title: string; description: string; rows: typeof opportunityRows; filter: string; setFilter: (value: string) => void }) {
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>Discover</span><h2>{title}</h2><p>{description}</p></div><Link className="cc-primary-link" href="/bursaries">Browse funding directory <ChevronRight size={17} /></Link></div><div className="cc-big-filter"><Search size={18} /><span>Filter by type</span>{["All","Bursary","Scholarship","Learnership","Internship"].map((type) => <button className={filter === type ? "is-active" : ""} key={type} onClick={() => setFilter(type)}>{type}</button>)}</div><div className="cc-directory-grid">{rows.map((item) => <Card key={item.title}><span className="cc-directory-icon"><item.icon size={24} /></span><Badge tone="purple">{item.kind}</Badge><h3>{item.title}</h3><p>{item.org}</p><strong>{item.value}</strong><small>Closes {item.deadline}</small><Link href={item.href}>View details <ChevronRight size={15} /></Link></Card>)}</div></div>;
}

function CalendarView({ checkedTasks, toggleTask }: { checkedTasks: number[]; toggleTask: (id: number) => void }) {
  const [visibleMonth, setVisibleMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const leadingDays = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, index) => { const day = index - leadingDays + 1; return day >= 1 && day <= daysInMonth ? day : null; });
  const todayKey = localDateKey(new Date());
  const monthTitle = visibleMonth.toLocaleDateString("en-ZA", { month: "long", year: "numeric" });
  const changeMonth = (amount: number) => setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>Plan</span><h2>Calendar & deadlines</h2><p>Keep application tasks, events and funding deadlines in one place.</p></div>{events.length ? <a className="cc-primary-link" href={calendarDownload} download="course-compass.ics">Export calendar <CalendarDays size={17} /></a> : <span>No verified events to export yet</span>}</div><div className="cc-calendar-layout"><Card><PanelTitle title={monthTitle} action={<div className="cc-month-nav"><Button variant="ghost" aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></Button><Button variant="ghost" aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={18} /></Button></div>} /><div className="cc-month-grid">{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((day) => <strong key={day}>{day}</strong>)}{cells.map((day, index) => { const date = day ? new Date(year, month, day) : null; const key = date ? localDateKey(date) : `empty-${index}`; const hasEvent = date ? events.some((event) => event.date === key) : false; return day ? <button aria-label={date!.toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" })} className={`${hasEvent ? "has-event" : ""} ${key === todayKey ? "is-today" : ""}`} key={key} type="button">{day}</button> : <span aria-hidden="true" key={key} />; })}</div></Card><Card><PanelTitle title="Your checklist" /><div className="cc-task-list">{!tasks.length ? <p>Your application records contain your document checklist. No tasks have been scheduled.</p> : null}{tasks.map((task) => <label className={checkedTasks.includes(task.id) ? "is-done" : ""} key={task.id}><input checked={checkedTasks.includes(task.id)} onChange={() => toggleTask(task.id)} type="checkbox" /><span className="cc-check">{checkedTasks.includes(task.id) ? <Check size={13} /> : null}</span><span><strong>{task.title}</strong><small>{task.due}</small></span><Badge tone={task.priority === "High" ? "red" : task.priority === "Medium" ? "orange" : "green"}>{task.priority}</Badge></label>)}</div></Card></div></div>;
}

function ProfilesView({ data }: { data: DashboardData | null }) {
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>Grow</span><h2>Academic profiles</h2><p>Review saved marks and recalculate your latest APS.</p></div><Link className="cc-primary-link" href="/aps-calculator">Create or update profile <ChevronRight size={17} /></Link></div><div className="cc-directory-grid">{data?.profiles.length ? data.profiles.map((profile) => <Card key={profile.id}><Badge tone="green">{profile.examStage}</Badge><h3>{profile.label}</h3><p>{profile.grade} · {profile.subjects.length} subjects</p><strong>{Math.round(profile.subjects.reduce((sum, subject) => sum + subject.mark, 0) / Math.max(1, profile.subjects.length))}% average</strong><small>Updated {new Date(profile.updatedAt).toLocaleDateString("en-ZA")}</small><Link href="/aps-calculator">Recalculate APS <ChevronRight size={15} /></Link></Card>) : <Card><EmptyState text="Calculate your APS to create your first academic profile." /></Card>}</div></div>;
}

function SavedView({ data, value, setValue, onAdd }: { data: DashboardData | null; value: string; setValue: (value: string) => void; onAdd: () => void }) {
  const programmes = data?.catalogue ?? [];
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>Discover</span><h2>Saved courses</h2><p>Keep a focused shortlist of programmes and career paths.</p></div></div><Card className="cc-inline-action"><select aria-label="Programme to save" value={value} onChange={(event) => setValue(event.target.value)}>{programmes.map((programme) => <option key={programme.id} value={programme.id}>{programme.name}</option>)}</select><Button onClick={onAdd}>Save programme</Button></Card><div className="cc-directory-grid">{data?.favourites.length ? data.favourites.map((record) => { const programme = programmes.find((item) => item.id === record.itemId) ?? legacyProgrammes.find((item) => item.id === record.itemId); return <Card key={record.id}><Badge tone="blue">{record.itemType}</Badge><h3>{programme?.name ?? record.itemId}</h3><p>Saved {new Date(record.createdAt).toLocaleDateString("en-ZA")}</p><Link href={programme ? programme.id.startsWith("cc-") ? `/courses/${programme.id}` : `/programmes/${programme.slug}` : "/programmes"}>Compare requirements <ChevronRight size={15} /></Link></Card>; }) : <Card><EmptyState text="Choose a programme above to begin your shortlist." /></Card>}</div></div>;
}

function ApplicationsView({ data, value, setValue, onAdd }: { data: DashboardData | null; value: string; setValue: (value: string) => void; onAdd: () => void }) {
  const programmes = data?.catalogue ?? [];
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>Plan</span><h2>Application tracker</h2><p>Track every choice from consideration to registration.</p></div></div><GuidedApplications/><Card className="cc-inline-action"><select aria-label="Programme to track" value={value} onChange={(event) => setValue(event.target.value)}>{programmes.map((programme) => <option key={programme.id} value={programme.id}>{programme.name}</option>)}</select><Button onClick={onAdd}>Track programme</Button></Card><div className="cc-application-list">{data?.applications.length ? data.applications.map((record) => { const programme = programmes.find((item) => item.id === record.programmeId) ?? legacyProgrammes.find((item) => item.id === record.programmeId); const institution = institutions.find((item) => item.id === record.institutionId); return <Card key={record.id}><span className="cc-app-school">{institution?.abbreviation ?? "Institution"}</span><div><h3>{programme?.name ?? record.programmeId}</h3><p>Updated {new Date(record.updatedAt).toLocaleDateString("en-ZA")}</p></div><Badge tone="orange">{record.status.replaceAll("_", " ")}</Badge><Link href={programme ? programme.id.startsWith("cc-") ? `/courses/${programme.id}` : `/programmes/${programme.slug}` : "/application-deadlines"}>{programme ? "View programme" : "Check deadlines"}</Link></Card>; }) : <Card><EmptyState text="Add a programme above to start tracking it." /></Card>}</div></div>;
}

function AccountView({ data, signedInUser }: { data: DashboardData | null; signedInUser: { displayName: string; email: string; role: string } }) {
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>More</span><h2>Account & privacy</h2><p>Your private Course Compass profile and data controls.</p></div></div><div className="cc-account-grid"><Card><span className="cc-account-avatar">{signedInUser.displayName.slice(0, 1)}</span><h3>{signedInUser.displayName}</h3><p>{signedInUser.email}</p><Badge tone="blue">{signedInUser.role}</Badge></Card><Card><h3>Application profile</h3><p>Keep your legal details and application contacts ready.</p><Link href="/application-profile">Edit my application profile</Link></Card><Card><h3>Your data</h3><p>{data?.profiles.length ?? 0} academic profiles · {data?.favourites.length ?? 0} saved choices · {data?.applications.length ?? 0} applications</p><a className="cc-primary-link" href="/api/v1/me/export">Export my data <ChevronRight size={16} /></a></Card><Card><h3>Session</h3><p>Sign out securely when using a shared device.</p><Link className="cc-primary-link" href="/signout-with-chatgpt?return_to=%2F">Sign out <ChevronRight size={16} /></Link></Card></div></div>;
}
