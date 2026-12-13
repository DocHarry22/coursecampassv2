import { Compass } from "lucide-react";
import Link from "next/link";
import { NewsletterForm } from "./public/NewsletterForm";

export function SiteFooter() {
  return <footer className="site-footer public-site-footer">
    <div className="public-newsletter">
      <div><span>STAY ONE STEP AHEAD</span><h2>Study planning, made clearer.</h2><p>Register interest in future Course Compass emails. Automated email delivery is not yet available.</p></div>
      <NewsletterForm />
    </div>
    <div className="footer-grid">
      <div className="footer-brand-column">
        <Link prefetch={false} className="brand brand-footer" href="/"><span className="brand-mark brand-mark-light" aria-hidden="true"><Compass size={24} /></span><span>Course<br />Compass</span></Link>
        <p>Helping South African students discover courses, browse institutions and build a practical plan for what comes next.</p>

      </div>
      <div><h2>Product</h2><a href="/product">All tools</a><a href="/product/how-it-works">How It Works</a><a href="/product/course-matching">Course Matching</a><a href="/aps-calculator">APS Calculator</a><a href="/product/application-tracker">Application Tracker</a><a href="/product/career-guidance">Career Guidance</a><a href="/product/affordability">Study costs</a><a href="/product/devices">Device support</a><a href="/pricing">Pricing</a></div>
      <div><h2>Explore</h2><Link prefetch={false} href="/courses">Courses</Link><Link prefetch={false} href="/institutions">Institutions</Link><Link prefetch={false} href="/bursaries">Bursaries</Link><Link prefetch={false} href="/careers">Career Paths</Link><a href="/application-deadlines">Check application dates</a></div>
      <div><h2>Resources</h2><Link href="/resources" prefetch={false}>Resource Library</Link><Link prefetch={false} href="/guides">Guides</Link><Link prefetch={false} href="/blog">Blog</Link><a href="/faq">FAQs</a><a href="/contact">Student Support</a></div>
      <div><h2>Company</h2><a href="/about">About</a><a href="/partners">Partners</a><a href="/contact">Contact</a></div>
      <div><h2>Legal</h2><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Use</a><a href="/cookies">Cookie Policy</a><a href="/accessibility">Accessibility</a></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} Course Compass. Made for South African students.</span><span>Guidance only. Always verify current requirements with the institution.</span></div>
  </footer>;
}
