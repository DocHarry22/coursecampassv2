import { getPublishedOfferings } from "@/lib/catalogue/server";
import { toCourse } from "@/lib/catalogue/client";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, Award, BookOpen, Bookmark, BriefcaseBusiness, Building2, CalendarDays,
  Check, CircleDollarSign, Compass, FileText, GraduationCap, MapPin,
  Search, SlidersHorizontal, Sparkles, Target, UsersRound,
} from "lucide-react";
import { admissionScoreRules } from "@/lib/admission-rules";
import { courseInstitutions } from "@/lib/courses/course-data";

export const metadata: Metadata = {
  title: "Find the right study path",
  description: "Discover South African courses, browse institutions, calculate APS and organise applications with Course Compass.",
  alternates: { canonical: "/" },
};

const discoveryCards = [
  { title: "Find Courses", text: "Check published intakes, campus details and entry requirements.", href: "/courses", icon: GraduationCap, tone: "blue" },
  { title: "Explore Institutions", text: "Browse institutions and check admission methods.", href: "/institutions", icon: Building2, tone: "green" },
  { title: "Find Financial Aid", text: "Search bursaries, scholarships and funding guidance.", href: "/bursaries", icon: CircleDollarSign, tone: "purple" },
  { title: "Plan Your Future", text: "Save choices and keep application tasks in one place.", href: "/product/application-tracker", icon: BriefcaseBusiness, tone: "orange" },
  { title: "Explore Career Interests", text: "Use your marks and interests to explore career paths.", href: "/career-matcher", icon: UsersRound, tone: "blue" },
];

const steps = [
  { title: "Search & Discover", text: "Find courses, institutions and opportunities that interest you.", icon: Search },
  { title: "Compare & Filter", text: "Use practical filters to understand your strongest options.", icon: SlidersHorizontal },
  { title: "Save & Plan", text: "Build a shortlist and organise the next steps in your journey.", icon: Bookmark },
  { title: "Apply & Achieve", text: "Track applications and prepare for important deadlines.", icon: Check },
];

const opportunityExamples = [
  { name: "NSFAS funding guidance", sponsor: "National student funding", type: "Public funding", summary: "Understand eligibility, documents and where to check the current application window." },
  { name: "Corporate bursary directory", sponsor: "Multiple sponsors", type: "Bursaries", summary: "Filter opportunities by study field and confirm criteria with the official sponsor." },
  { name: "Learnership pathways", sponsor: "Employers and SETAs", type: "Work-based learning", summary: "Explore practical routes while checking every current advert at its official source." },
];

const testimonials = [
  { initials: "LM", name: "Learner scenario", location: "Limpopo", field: "Engineering interests", quote: "I can compare more than one route instead of treating one course as my only option." },
  { initials: "KN", name: "Learner scenario", location: "KwaZulu-Natal", field: "Health sciences", quote: "Seeing the APS method and source helps me know what I still need to verify." },
  { initials: "TB", name: "Learner scenario", location: "Gauteng", field: "Technology", quote: "My saved choices and next tasks finally feel like one manageable plan." },
];

function DashboardPreview() {
  return <div className="home-dashboard-preview" aria-label="Course Compass student dashboard preview">
    <aside><div className="preview-logo"><Compass size={18} /><strong>Course<br />Compass</strong></div><span className="is-active"><Target size={13} />Dashboard</span><small>DISCOVER</small><span><Search size={13} />Search</span><span><GraduationCap size={13} />Courses</span><span><Building2 size={13} />Institutions</span><span><SlidersHorizontal size={13} />Compare</span><small>PLAN</small><span><FileText size={13} />Applications</span><span><CalendarDays size={13} />Calendar</span><small>GROW</small><span><BookOpen size={13} />Study Hub</span></aside>
    <div className="preview-main"><header><div><strong>Good morning, Student! 👋</strong><small>Example dashboard with fictional figures.</small></div><div className="preview-search"><Search size={12} />Search your dashboard</div></header>
      <div className="preview-stats"><article><GraduationCap /><div><small>Saved choices</small><strong>12</strong></div></article><article><Building2 /><div><small>Institutions</small><strong>8</strong></div></article><article className="preview-aps"><Target /><div><small>APS snapshot</small><strong>35</strong></div></article><article><Award /><div><small>Opportunities</small><strong>6</strong></div></article></div>
      <div className="preview-grid"><article className="preview-progress"><div><strong>Academic progress</strong><span>Illustrative</span></div><div className="preview-ring"><b>68%</b><small>Profile ready</small></div><ul><li><span>Mathematics</span><i style={{ width: "75%" }} /></li><li><span>Physical Sciences</span><i style={{ width: "61%" }} /></li><li><span>English</span><i style={{ width: "82%" }} /></li></ul></article>
      <article className="preview-tasks"><strong>Upcoming tasks</strong>{["Compare APS methods", "Prepare documents", "Review saved course"].map((task, index) => <p key={task}><span /><span>{task}<small>Planning task {index + 1}</small></span><em>{index === 0 ? "High" : "Plan"}</em></p>)}</article>
      <article className="preview-events"><strong>Upcoming events</strong>{[["18","Open day research"],["24","Bursary checklist"],["29","Career planning"]].map((event) => <p key={event[0]}><b>JUL<br /><span>{event[0]}</span></b><span>{event[1]}<small>Course Compass plan</small></span></p>)}</article></div>
    </div>
  </div>;
}

export default async function Home() {
  const verifiedRuleCount = admissionScoreRules.filter((rule) => rule.confidence === "verified").length;
  const researchedInstitutionCount = new Set(admissionScoreRules.map((rule) => rule.institutionId)).size;
  const published = await getPublishedOfferings().catch(() => []);
  const firstPerInstitution = [...new Map(published.map((item)=>[item.institutionId,item])).values()];
  const featuredCourses = [...firstPerInstitution,...published.filter((item)=>!firstPerInstitution.includes(item))].map(toCourse).slice(0,6);
  const featuredInstitutions = courseInstitutions.slice(0, 6);

  return <div className="public-home">
    <section className="public-hero section-shell">
      <div className="public-hero-copy"><div className="public-eyebrow"><Sparkles size={15} />Your Future. Mapped.</div><h1>Find the Right Path.<br />Build <em>Your Future.</em></h1><p>Course Compass helps South African students discover courses, browse institutions and find opportunities that match their goals.</p><div className="public-hero-actions"><Link className="button button-primary" href="/signup">Get Started Free</Link><Link className="button button-secondary" href="/courses">Explore Courses</Link></div>
        <form className="home-search" action="/courses" method="get" role="search"><Search size={21} aria-hidden="true" /><input name="q" aria-label="Search published programmes" placeholder="Search programmes or institutions..." /><button className="button button-primary" type="submit">Explore Now</button></form>
        <div className="popular-searches"><span>Popular searches:</span>{["Chemical", "Civil", "Electrical", "Mechanical", "Engineering"].map((term) => <Link href={`/courses?q=${encodeURIComponent(term)}`} key={term}>{term}</Link>)}</div>
      </div>
      <DashboardPreview />
    </section>

    <section className="section-shell discovery-grid" aria-label="Explore Course Compass">{discoveryCards.map(({ icon: Icon, ...card }) => <Link className="discovery-card" href={card.href} key={card.title}><span className={`icon-orb ${card.tone}`}><Icon size={25} /></span><span><strong>{card.title}</strong><small>{card.text}</small></span><ArrowRight size={17} /></Link>)}</section>

    <section className="section-shell public-stat-strip" aria-label="Course Compass platform facts"><div><GraduationCap /><strong>{verifiedRuleCount}</strong><span>Source-linked admission methods</span></div><div><Building2 /><strong>{researchedInstitutionCount}</strong><span>Institutions researched</span></div><div><Target /><strong>{published.length || "Check"}</strong><span>Published study routes</span></div><div><UsersRound /><strong>Guest-first</strong><span>Public discovery access</span></div><div><Award /><strong>Source-linked</strong><span>Research standard</span></div></section>

    <section className="section-shell how-cta-panel"><div className="home-how"><div className="home-section-heading centered"><span>SIMPLE STEPS</span><h2>How Course Compass Works</h2></div><div className="home-steps">{steps.map(({ icon: Icon, ...step }, index) => <article key={step.title}><div className="step-marker"><b>{index + 1}</b><span><Icon size={19} /></span></div><h3>{step.title}</h3><p>{step.text}</p></article>)}</div></div><div className="home-mini-cta"><span>START TODAY</span><h2>Start Your Journey Today</h2><p>Explore without signing in. Create a free account to save courses and complete your private profile to track applications.</p><div><Link className="button button-white" href="/signup">Get Started Free</Link><Link className="button button-outline-white" href="/product">All tools</Link></div></div></section>

    <section className="section-shell personalisation-section"><div className="personalisation-copy"><span className="section-kicker">PERSONALISED FOR YOU</span><h2>Recommendations built around your real study profile.</h2><p>Add the information you are comfortable sharing and see how different factors shape your options. Course Compass explains the match; it never guarantees admission.</p><div className="personalisation-tags">{["School subjects", "Marks", "APS score", "Study interests", "Preferred province", "Qualification type", "Financial needs", "Career goals"].map((item) => <span key={item}><Check size={14} />{item}</span>)}</div><Link className="button button-primary" href="/aps-calculator">Calculate My APS <ArrowRight size={17} /></Link></div><div className="match-card"><div className="match-card-top"><Target size={24} /><span><small>Your match profile</small><strong>More context. Clearer options.</strong></span></div>{[["Academic fit","82%"],["Subject alignment","Strong"],["Location preference","Gauteng"],["Funding pathway","Explore"]].map((row) => <div className="match-row" key={row[0]}><span>{row[0]}</span><strong>{row[1]}</strong></div>)}<small>Illustrative preview — not an admission result.</small></div></section>

    <section className="home-content-section section-shell"><div className="home-section-heading"><div><span>EXPLORE PROGRAMMES</span><h2>Published study routes</h2><p>{featuredCourses.length ? "Compare the recorded details for these intakes." : "No published routes to display here. Open the catalogue to retry or explore other options."}</p></div><Link href="/courses">Browse all courses <ArrowRight size={16} /></Link></div><div className="data-notice">Selected intakes only. Check the provider’s entry rules and application window. Fees are estimates or unconfirmed.</div><div className="featured-course-grid">{featuredCourses.map((course) => <article className="featured-course-card" key={course.id}><div className="course-image" role="img" aria-label={`CourseCompass programme illustration for ${course.institutionName}`} style={{ backgroundImage: `linear-gradient(0deg, rgba(4,30,73,.6), transparent 65%), url(${course.campusImage})` }}><span>{course.status}</span></div><div><span className="course-type">{course.qualificationType.replaceAll("-", " ")}</span><h3>{course.title}</h3><p><Building2 size={14} />{course.institutionName}</p><div className="course-meta"><span><MapPin size={14} />{course.province}</span><span><BookOpen size={14} />{course.studyMode}</span><span><Target size={14} />{course.apsRequired === null ? "Check trade requirements" : `Recorded APS minimum ${course.apsRequired}`}</span></div><Link className="button button-secondary" href={`/courses/${course.id}`}>View Course</Link></div></article>)}</div></section>

    <section className="home-content-section institution-section"><div className="section-shell"><div className="home-section-heading"><div><span>SOUTH AFRICAN STUDY OPTIONS</span><h2>Explore institutions</h2><p>Compare researched institution profiles without unsupported ranking labels.</p></div><Link href="/institutions">View all institutions <ArrowRight size={16} /></Link></div><div className="institution-grid">{featuredInstitutions.map((institution) => <article key={institution.id}><div className="institution-initials">{institution.shortName}</div><h3>{institution.name}</h3><p><MapPin size={14} />{institution.city}, {institution.province}</p><span>Institution profile</span><Link className="button button-secondary" href={`/institutions/${institution.slug}`}>View Institution</Link></article>)}</div></div></section>

    <section className="home-content-section section-shell"><div className="home-section-heading"><div><span>FUND YOUR STUDIES</span><h2>Bursaries and scholarships</h2><p>Start with clear opportunity categories, then verify details with the official source.</p></div><Link href="/bursaries">Explore funding <ArrowRight size={16} /></Link></div><div className="opportunity-grid">{opportunityExamples.map((item, index) => <article key={item.name}><span className={`icon-orb ${["purple","green","orange"][index]}`}><Award size={23} /></span><span className="example-label">PLANNING GUIDE</span><h3>{item.name}</h3><p>{item.summary}</p><dl><div><dt>Sponsor</dt><dd>{item.sponsor}</dd></div><div><dt>Funding type</dt><dd>{item.type}</dd></div><div><dt>Closing date</dt><dd>Check official source</dd></div></dl><Link href="/bursaries">Browse funding <ArrowRight size={15} /></Link></article>)}</div></section>

    <section className="home-content-section testimonial-section"><div className="section-shell"><div className="home-section-heading centered"><span>STUDENT PERSPECTIVES</span><h2>What a clearer plan can feel like</h2><p>Illustrative scenarios only — these are not verified user testimonials.</p></div><div className="testimonial-grid">{testimonials.map((item) => <article key={item.location}><div><span>{item.initials}</span><p><strong>{item.name}</strong><small>{item.location} · {item.field}</small></p></div><blockquote>“{item.quote}”</blockquote><em>Illustrative scenario</em></article>)}</div></div></section>

    <section className="section-shell final-public-cta"><div><span>YOUR FUTURE. MAPPED.</span><h2>Start Your Journey Today</h2><p>Explore without signing in. Create a free account to save courses and complete your private profile to track applications.</p></div><div><Link className="button button-white" href="/signup">Get Started Free</Link><Link className="button button-outline-white" href="/product/how-it-works">Learn More</Link></div></section>
  </div>;
}
