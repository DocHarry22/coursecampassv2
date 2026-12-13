"use client";
import {LaunchLinks} from "@/app/funding/plan/LaunchLinks";
import type {View as BudgetView} from "@/lib/funding/budget";
import {AddChoice,TrayLinks} from "@/app/compare/Tray";
import {learnerStorage} from "@/lib/access/storage";
import { GuidedApplications } from "@/app/components/applications/GuidedApplications";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Award, Bell, BookOpen, ClipboardList, BriefcaseBusiness, Building2, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign, Compass, FileText,
  Globe2, GraduationCap, HeartHandshake, LayoutDashboard, MapPin, Menu,
  Moon, PanelLeftClose, Search,
  Settings, Sparkles, Sun, Target, UserRound, UsersRound, X, Zap,
} from "lucide-react";
import { programmes as legacyProgrammes, institutions, type SubjectMark } from "@/lib/coursecompass";
import { summarizeRecordedMarks } from "@/lib/dashboard/recorded-marks";
import { Badge, Button, Card, Input, Tooltip } from "@/app/components/ui/dashboard-primitives";
import { DashboardSwitcher } from "@/app/components/DashboardSwitcher";

type View = "overview" | "profiles" | "saved" | "applications" | "opportunities" | "account";
interface FavouriteRecord { id: string; itemType: "programme" | "career"; itemId: string; createdAt: string }
interface ApplicationRecord { id: string; institutionId: string; programmeId: string; status: string; updatedAt: string }
interface ProfileRecord { id: string; label: string; grade: string; examStage: string; subjects: SubjectMark[]; updatedAt: string }
interface CatalogueChoice { id: string; name: string; institutionId: string; institutionName: string; qualificationType: string; province: string; slug: string }
interface DashboardData {
  catalogue?: CatalogueChoice[];
  counts?: { profiles: number; favourites: number; applications: number; resourceBookmarks: number } | null;
  user: { displayName: string; email: string; role: string; createdAt: string };
  profiles: ProfileRecord[];
  favourites: FavouriteRecord[];
  applications: ApplicationRecord[];
}
interface ApiEnvelope<T> { ok: boolean; data?: T; error?: { message?: string } }

const qualificationLabel = (type: string) => type === "bachelors-degree" ? "Bachelor’s degree" : type.replaceAll("-", " ");

// No sample funding windows, events or tasks are attached to a real account.
const opportunityRows: Array<{ title: string; org: string; value: string; deadline: string; kind: string; icon: LucideIcon; href: string }> = [];
const navGroups: Array<{ label: string; items: Array<{ label: string; icon: LucideIcon; view?: View; href?: string }> }> = [
  { label: "Discover", items: [
    { label: "Search", icon: Search, href: "/search" },
    { label: "Courses", icon: GraduationCap, href: "/courses" },
    { label: "Saved courses", icon: GraduationCap, view: "saved" },
    { label: "All tools", icon: BookOpen, href: "/product" },
    { label: "My plan & features", icon: BookOpen, href: "/account/plan" },
    { label: "Build a study pack", icon: BookOpen, href: "/resources/study-pack" },
    { label: "Saved resources", icon: BookOpen, href: "/resources/saved" },
    { label: "My contributions", icon: BookOpen, href: "/resources/contributions" },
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
    { label: "Application practice and devices", icon: BookOpen, href: "/product?q=assistance" },
    { label: "Review a plan together", icon: BookOpen, href: "/product?q=sharing" },
    { label: "Application tools", icon: ClipboardList, href: "/product?goal=apply&q=applications" },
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

export function DashboardClient({ signedInUser,revision,planSummary,views,scenarioTools }: { views:BudgetView[];scenarioTools:{id:string;title:string;href:string;accessLabel:string}[];revision:string;planSummary:string;signedInUser: { displayName: string; email: string; role: string; adminRole?: string | null } }) {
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
  const [newFavourite, setNewFavourite] = useState("");
  const [newApplication, setNewApplication] = useState("");

  const loadDashboard = useCallback(async () => {
    const signal = AbortSignal.timeout(12000);
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest<DashboardData>("/api/v1/me", { signal });
      setData(result);
      const firstCourse = result.catalogue?.[0]?.id ?? "";
      setNewFavourite((id) => id || firstCourse);
      setNewApplication((id) => id || firstCourse);
    } catch (requestError) {
      setError(signal.aborted
        ? "Loading your dashboard took too long. Please try again."
        : requestError instanceof Error && !(requestError instanceof SyntaxError)
          ? requestError.message
          : "Your private records could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
      const view = new URLSearchParams(location.search).get("view");
      if(view==="saved"||view==="applications"||view==="account"||view==="profiles") setView(view);
      setDark(learnerStorage().getItem("cc-theme") === "dark");
      const savedLanguage = learnerStorage().getItem("cc-language");
      if (savedLanguage && ["en", "zu", "af", "st"].includes(savedLanguage)) {
        setLanguage(savedLanguage);
        document.documentElement.lang = savedLanguage;
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 2600); return () => window.clearTimeout(timer); }, [toast]);

  const filteredCourses = useMemo(() => (data?.catalogue ?? []).filter((item) =>
    (courseType === "All" || item.qualificationType === courseType)
    && `${item.name} ${item.institutionName}`.toLowerCase().includes(query.trim().toLowerCase()),
  ), [courseType, query, data?.catalogue]);
  const filteredOpportunities = useMemo(() => opportunityRows.filter((row) => (opportunityType === "All" || row.kind === opportunityType) && `${row.title} ${row.org}`.toLowerCase().includes(query.toLowerCase())), [opportunityType, query]);
  const firstName = signedInUser.displayName.split(" ")[0] || "Student";

  function navigate(next: View) { setView(next); setMobileOpen(false); setQuery(""); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function toggleTheme() { setDark((current) => { learnerStorage().setItem("cc-theme", current ? "light" : "dark"); return !current; }); }
  function changeLanguage(nextLanguage: string) {
    setLanguage(nextLanguage);
    learnerStorage().setItem("cc-language", nextLanguage);
    document.documentElement.lang = nextLanguage;
  }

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
        <details className="cc-nav-group" open><summary><span>Study scenarios</span><ChevronDown size={15}/></summary>
          <div>{scenarioTools.map(item=><a className="cc-nav-item" key={item.id} href={item.href} data-scenario-tool={item.id}><Target size={18}/><span>{item.title}<small style={{display:"block"}}>{item.accessLabel}</small></span></a>)}</div>
        </details>
        <details className="cc-nav-group" open><summary><span>More</span><ChevronDown size={15} /></summary><div><button className={`cc-nav-item ${view === "account" ? "is-active" : ""}`} onClick={() => navigate("account")}><Settings size={18} /><span>Settings</span></button></div></details>
      </nav>
      <div className="cc-sidebar-bottom"><div className="cc-upgrade" data-policy={revision}><Sparkles size={20} /><strong>My plan</strong><span>{planSummary}</span><a href="/account/plan">View my features</a><a href="/product?goal=apply&status=preview">Application tools</a></div><button className="cc-collapse" onClick={() => setSidebarCollapsed((value) => !value)}><PanelLeftClose size={18} /><span>Collapse menu</span></button></div>
    </aside>

    <div className="cc-main-shell">
      <header className="cc-topbar">
        <div className="cc-greeting"><Button variant="ghost" className="cc-mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={22} /></Button><div><h1>{view === "overview" ? `Welcome, ${firstName}!` : view.replace(/\b\w/g, (letter) => letter.toUpperCase())}</h1><p>{view === "overview" ? "Here’s your study and opportunity overview." : "Manage your Course Compass journey."}</p></div></div>
        <form className="cc-global-search" onSubmit={(event) => { event.preventDefault(); router.push(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search"); }} role="search"><Search size={18} /><Input aria-label="Search CourseCompass" placeholder="Search courses, institutions, opportunities…" value={query} onChange={(event) => setQuery(event.target.value)} />{query ? <button aria-label="Clear search" onClick={() => setQuery("")} type="button"><X size={16} /></button> : null}</form>
        <div className="cc-header-actions"><DashboardSwitcher canAccessAdmin={Boolean(signedInUser.adminRole)} compact /><label className="cc-language"><Globe2 aria-hidden="true" size={17} /><span className="sr-only">Language</span><select aria-label="Language" onChange={(event) => changeLanguage(event.target.value)} value={language}><option value="en">English</option><option value="zu">isiZulu</option><option value="af">Afrikaans</option><option value="st">Sesotho</option></select></label><Tooltip label={dark ? "Use light mode" : "Use dark mode"}><Button variant="ghost" aria-label="Toggle dark mode" onClick={toggleTheme}>{dark ? <Sun size={19} /> : <Moon size={19} />}</Button></Tooltip><Tooltip label="Open application tracker"><Button variant="ghost" aria-label="Open application tracker" onClick={() => navigate("applications")}><Bell size={19} /></Button></Tooltip><button className="cc-profile" onClick={() => navigate("account")}><span>{firstName.charAt(0)}{signedInUser.displayName.split(" ")[1]?.charAt(0) ?? ""}</span><div><strong>{signedInUser.displayName}</strong><small>Student</small></div><ChevronRight size={15} /></button></div>
      </header>

      <div className="cc-content">
        {error ? <div className="cc-alert" role="alert"><p>{error}</p><button className="button button-secondary" type="button" onClick={() => void loadDashboard()}>Retry dashboard</button></div> : null}
        {loading ? <div className="cc-loading" role="status"><span /><span /><span /><p>Preparing your dashboard…</p></div> : null}
        {data && (view==="overview"||view==="saved"||view==="opportunities") && <LaunchLinks views={views}/>}
        {data && view === "overview" ? <Overview data={data} query={query} filteredCourses={filteredCourses} courseType={courseType} setCourseType={setCourseType} navigate={navigate} /> : null}
        {data && view === "opportunities" ? <Directory title="Funding & work opportunities" description="Bursaries, scholarships, learnerships and internships selected for South African students." rows={filteredOpportunities} filter={opportunityType} setFilter={setOpportunityType} /> : null}
        {data && view === "profiles" ? <ProfilesView data={data} /> : null}
        {data && view === "saved" ? <SavedView data={data} value={newFavourite} setValue={setNewFavourite} onAdd={addFavourite} /> : null}
        {data && view === "applications" ? <ApplicationsView data={data} value={newApplication} setValue={setNewApplication} onAdd={addApplication} /> : null}
        {data && view === "account" ? <AccountView data={data} signedInUser={signedInUser} /> : null}
      </div>
    </div>
    {toast ? <div className="cc-toast" role="status"><Check size={17} />{toast}</div> : null}
  </div>;
}

function Overview({ data, query, filteredCourses, courseType, setCourseType, navigate }: {
  data: DashboardData; query: string; filteredCourses: CatalogueChoice[]; courseType: string;
  setCourseType: (value: string) => void;
  navigate: (view: View) => void;
}) {
  const catalogue = data.catalogue ?? [];
  const latestProfile = data.profiles[0];
  const marks = summarizeRecordedMarks(latestProfile?.subjects);
  const qualificationTypes = Array.from(new Set(catalogue.map(({ qualificationType }) => qualificationType))).sort();
  const institutionsByProvince = new Map<string, Set<string>>();
  for (const { province, institutionId } of catalogue) {
    const ids = institutionsByProvince.get(province) ?? new Set<string>();
    ids.add(institutionId);
    institutionsByProvince.set(province, ids);
  }
  const summaries = [
    { label: "Saved choices", value: data.counts?.favourites ?? data.favourites.length, sub: "Programmes & careers", icon: GraduationCap, tone: "blue" },
    { label: "Profiles", value: data.counts?.profiles ?? data.profiles.length, sub: "Academic profiles", icon: UserRound, tone: "green" },
    { label: "Applications", value: data.counts?.applications ?? data.applications.length, sub: "Tracked choices", icon: FileText, tone: "hero" },
    { label: "Saved resources", value: data.counts?.resourceBookmarks ?? 0, sub: "Bookmarks including study packs", icon: BookOpen, tone: "purple" },
    { label: "Published courses", value: catalogue.length, sub: "CourseCompass catalogue", icon: BriefcaseBusiness, tone: "orange" },
  ];
  return <>
    <section className="cc-summary-grid" aria-label="Summary">
      {summaries.map((item) => <Card className={`cc-summary cc-summary-${item.tone}`} key={item.label}><span className="cc-summary-icon"><item.icon size={25} /></span><div><span>{item.label}</span><strong>{item.value}</strong><small>{item.sub}</small></div></Card>)}
    </section>
    <Link className="cc-primary-link cc-metric-help" href="/resources/methodology#dashboard">How these figures are calculated</Link>
    <section className="cc-dashboard-grid cc-dashboard-grid-top">
      <Card className="cc-progress-card">
        <TrayLinks/><PanelTitle title="Latest saved marks" icon={Target} action={<Link href="/resources/methodology#recorded-marks">How it’s calculated</Link>} />
        {marks.average === null ? <p>Your latest academic profile has no recorded marks. <Link href="/aps-calculator">Add marks with the APS calculator</Link>.</p> : <>
          <p className="cc-mark-profile">{latestProfile.label} · {latestProfile.grade}</p>
          <div className="cc-progress-body">
            <div className="cc-progress-ring" style={{ "--progress": `${marks.average}%` } as React.CSSProperties}><strong>{marks.average}%</strong><span>Recorded average</span></div>
            <div className="cc-subjects">{marks.subjects.map(({ subjectId, name, mark }, index) => <div className="cc-subject" key={`${subjectId}-${index}`}>
              <div><span>{name}</span><strong>{mark}%</strong></div><div className="cc-bar" aria-hidden="true"><i className="cc-bar-blue" style={{ width: `${mark}%` }} /></div>
            </div>)}</div>
          </div>
        </>}
      </Card>
      <Card><PanelTitle title="My tasks" icon={FileText} action={<a href="/calendar?view=tasks">Manage tasks</a>} /><p>Keep your own next actions, due dates and priorities on Free.</p></Card>
      <Card><PanelTitle title="Application dates" icon={CalendarDays} action={<a href="/calendar">Open calendar</a>} /><p><Link href="/application-deadlines">Browse free public dates</Link> or plan individual deadlines with Pro.</p></Card>
    </section>
    <section className="cc-dashboard-grid cc-dashboard-grid-bottom">
      <Card><PanelTitle title="Published study options" icon={GraduationCap} action={<Link href="/courses">Browse courses</Link>} />
        {qualificationTypes.length > 1 ? <div className="cc-filter-row">{["All", ...qualificationTypes].map((type) => <button className={courseType === type ? "is-active" : ""} key={type} onClick={() => setCourseType(type)}>{qualificationLabel(type)}</button>)}</div> : null}
        {filteredCourses.length ? <div className="cc-course-list">{filteredCourses.slice(0, 6).map((course) => <Link href={`/courses/${course.id}`} key={course.id}>
          <span className="cc-course-avatar cc-tone-blue"><GraduationCap size={17} aria-hidden="true" /></span>
          <span><strong>{course.name}</strong><small>{course.institutionName}</small></span><Badge tone="blue">{qualificationLabel(course.qualificationType)}</Badge><span className="cc-match">View</span>
        </Link>)}</div> : <EmptyState text={query ? `Try a broader search than “${query}”.` : "Browse the course directory for more options."} />}
      </Card>
      <Card><PanelTitle title="Funding and bursaries" icon={Award} action={<Link href="/bursaries">View funding</Link>} />
        <p>See published opportunities and check which application route applies to you.</p>
        <Link className="cc-primary-link" href="/resources?collection=funding">Funding guides and checklists</Link>
      </Card>
      <Card><PanelTitle title="Catalogue by province" icon={MapPin} action={<Link href="/resources/methodology#dashboard">See coverage</Link>} />
        <p>Institutions represented by published course offerings.</p>
        <dl className="cc-province-counts">{[...institutionsByProvince].sort(([a], [b]) => a.localeCompare(b)).map(([province, ids]) => (
          <div key={province}><dt>{province}</dt><dd>{ids.size} {ids.size === 1 ? "institution" : "institutions"}</dd></div>
        ))}</dl>
      </Card>
    </section>
    <Card className="cc-quick-card"><PanelTitle title="Quick actions" icon={Zap} /><div className="cc-quick-grid">{[
      [Search,"Search courses","/search","blue"],[Target,"Compare APS","/aps-calculator","purple"],[CircleDollarSign,"Find bursaries","/bursaries","green"],[CalendarDays,"Application dates","/application-deadlines","green"],[BriefcaseBusiness,"Explore careers","/careers","orange"],[Building2,"Explore institutions","/institutions","blue"],
    ].map(([Icon,label,href,tone]) => <Link href={href as string} key={label as string}><span className={`cc-tone-${tone}`}><Icon size={20} /></span>{label as string}<ChevronRight size={16} /></Link>)}</div></Card>
  </>;
}

function Directory({ title, description, rows, filter, setFilter }: { title: string; description: string; rows: typeof opportunityRows; filter: string; setFilter: (value: string) => void }) {
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>Discover</span><h2>{title}</h2><p>{description}</p></div><Link className="cc-primary-link" href="/bursaries">Browse funding directory <ChevronRight size={17} /></Link></div><div className="cc-big-filter"><Search size={18} /><span>Filter by type</span>{["All","Bursary","Scholarship","Learnership","Internship"].map((type) => <button className={filter === type ? "is-active" : ""} key={type} onClick={() => setFilter(type)}>{type}</button>)}</div><div className="cc-directory-grid">{rows.map((item) => <Card key={item.title}><span className="cc-directory-icon"><item.icon size={24} /></span><Badge tone="purple">{item.kind}</Badge><h3>{item.title}</h3><p>{item.org}</p><strong>{item.value}</strong><small>Closes {item.deadline}</small><Link href={item.href}>View details <ChevronRight size={15} /></Link></Card>)}</div></div>;
}

function ProfilesView({ data }: { data: DashboardData | null }) {
  return <div className="cc-page-view">
    <div className="cc-view-heading"><div><span>Grow</span><h2>Academic profiles</h2><p>Review saved marks and recalculate your APS.</p></div>
      <Link className="cc-primary-link" href="/aps-calculator">Save new results <ChevronRight size={17} /></Link>
    </div>
    <div className="cc-directory-grid">{data?.profiles.length ? data.profiles.map((profile) => {
      const { average, subjects } = summarizeRecordedMarks(profile.subjects);
      return <Card key={profile.id}><Badge tone="green">{profile.examStage}</Badge><h3>{profile.label}</h3>
        <p>{profile.grade} · {subjects.length} subjects</p><strong>{average === null ? "No marks recorded" : `${average}% recorded average`}</strong>
        <small>Updated {new Date(profile.updatedAt).toLocaleDateString("en-ZA")}</small><Link onClick={()=>learnerStorage(true).setItem("coursecompass:profile-prefill",JSON.stringify({subjects:profile.subjects,examStage:profile.examStage}))} href="/aps-calculator">Recalculate APS <ChevronRight size={15} /></Link>
      </Card>;
    }) : <Card><EmptyState text="Calculate your APS to create your first academic profile." /></Card>}</div>
  </div>;
}

function SavedView({ data, value, setValue, onAdd }: { data: DashboardData | null; value: string; setValue: (value: string) => void; onAdd: () => void }) {
  const programmes = data?.catalogue ?? [];
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>Discover</span><h2>Saved courses</h2><p>Keep a focused shortlist of programmes and career paths.</p></div></div><TrayLinks/><Card className="cc-inline-action"><select aria-label="Programme to save" value={value} onChange={(event) => setValue(event.target.value)}>{programmes.map((programme) => <option key={programme.id} value={programme.id}>{programme.name}</option>)}</select><Button onClick={onAdd}>Save programme</Button></Card><div className="cc-directory-grid">{data?.favourites.length ? data.favourites.map((record) => { const programme = programmes.find((item) => item.id === record.itemId) ?? legacyProgrammes.find((item) => item.id === record.itemId); return <Card key={record.id}><Badge tone="blue">{record.itemType}</Badge><h3>{programme?.name ?? record.itemId}</h3><p>Saved {new Date(record.createdAt).toLocaleDateString("en-ZA")}</p><Link href={programme ? programme.id.startsWith("cc-") ? `/courses/${programme.id}` : `/programmes/${programme.slug}` : "/programmes"}>Compare requirements <ChevronRight size={15} /></Link>{programme?.id.startsWith("cc-") && <AddChoice id={programme.id} name={programme.name}/>}</Card>; }) : <Card><EmptyState text="Choose a programme above to begin your shortlist." /></Card>}</div></div>;
}

function ApplicationsView({ data, value, setValue, onAdd }: { data: DashboardData | null; value: string; setValue: (value: string) => void; onAdd: () => void }) {
  const programmes = data?.catalogue ?? [];
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>Plan</span><h2>Application tracker</h2><p>Update your progress manually. <a href="/calendar?view=tasks">Free manual tasks</a> · <a href="/calendar?view=timeline">Timeline</a> · <Link href="/application-deadlines">Check application dates</Link></p></div></div><GuidedApplications/><Card className="cc-inline-action"><select aria-label="Programme to track" value={value} onChange={(event) => setValue(event.target.value)}>{programmes.map((programme) => <option key={programme.id} value={programme.id}>{programme.name}</option>)}</select><Button onClick={onAdd}>Track programme</Button></Card><div className="cc-application-list">{data?.applications.length ? data.applications.map((record) => { const programme = programmes.find((item) => item.id === record.programmeId) ?? legacyProgrammes.find((item) => item.id === record.programmeId); const institution = institutions.find((item) => item.id === record.institutionId); return <Card key={record.id}><span className="cc-app-school">{institution?.abbreviation ?? "Institution"}</span><div><h3>{programme?.name ?? record.programmeId}</h3><p>Updated {new Date(record.updatedAt).toLocaleDateString("en-ZA")}</p></div><Badge tone="orange">{record.status.replaceAll("_", " ")}</Badge><Link href={programme ? programme.id.startsWith("cc-") ? `/courses/${programme.id}` : `/programmes/${programme.slug}` : "/application-deadlines"}>{programme ? "View programme" : "Check deadlines"}</Link></Card>; }) : <Card><EmptyState text="Add a programme above to start tracking it." /></Card>}</div></div>;
}

function AccountView({ data, signedInUser }: { data: DashboardData | null; signedInUser: { displayName: string; email: string; role: string } }) {
  return <div className="cc-page-view"><div className="cc-view-heading"><div><span>More</span><h2>Account & privacy</h2><a className="pa-link" href="/account/plan">My plan and features</a><p>Your private Course Compass profile and data controls.</p></div></div><div className="cc-account-grid"><Card><span className="cc-account-avatar">{signedInUser.displayName.slice(0, 1)}</span><h3>{signedInUser.displayName}</h3><p>{signedInUser.email}</p><Badge tone="blue">{signedInUser.role}</Badge></Card><Card><h3>Application profile</h3><p>Keep your legal details and application contacts ready.</p><Link href="/application-profile">Edit my application profile</Link></Card><Card><h3>Your data</h3><p>{data?.profiles.length ?? 0} academic profiles · {data?.favourites.length ?? 0} saved choices · {data?.applications.length ?? 0} applications</p><a className="cc-primary-link" href="/api/v1/me/export">Export my data <ChevronRight size={16} /></a><a className="pa-link" href="/account/plan#privacy">Manage privacy and deletion</a></Card><Card><h3>Session</h3><p>Sign out securely when using a shared device.</p><Link className="cc-primary-link" href="/signout-with-chatgpt?return_to=%2F">Sign out <ChevronRight size={16} /></Link></Card></div></div>;
}
