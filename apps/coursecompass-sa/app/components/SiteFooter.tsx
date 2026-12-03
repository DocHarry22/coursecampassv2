import Link from "next/link";
import { Compass, Globe2, MessageCircle, Share2, Video } from "lucide-react";
import { NewsletterForm } from "./public/NewsletterForm";

export function SiteFooter() {
  return <footer className="site-footer public-site-footer">
    <div className="public-newsletter">
      <div><span>STAY ONE STEP AHEAD</span><h2>Study planning, made clearer.</h2><p>Register interest in future Course Compass emails. Automated email delivery is not yet available.</p></div>
      <NewsletterForm />
    </div>
    <div className="footer-grid">
      <div className="footer-brand-column">
        <Link className="brand brand-footer" href="/"><span className="brand-mark brand-mark-light" aria-hidden="true"><Compass size={24} /></span><span>Course<br />Compass</span></Link>
        <p>Helping South African students discover courses, compare institutions and build a practical plan for what comes next.</p>

      </div>
      <div><h2>Product</h2><Link href="/product/how-it-works">How It Works</Link><Link href="/product/course-matching">Course Matching</Link><Link href="/aps-calculator">APS Calculator</Link><Link href="/product/application-tracker">Application Tracker</Link><Link href="/product/career-guidance">Career Guidance</Link><Link href="/pricing">Pricing</Link></div>
      <div><h2>Explore</h2><Link href="/courses">Courses</Link><Link href="/institutions">Institutions</Link><Link href="/scholarships">Bursaries</Link><Link href="/careers">Career Paths</Link><Link href="/deadlines">Deadlines</Link></div>
      <div><h2>Resources</h2><Link href="/guides">Guides</Link><Link href="/blog">Blog</Link><Link href="/faq">FAQs</Link><Link href="/contact">Student Support</Link></div>
      <div><h2>Company</h2><Link href="/about">About</Link><Link href="/partners">Partners</Link><Link href="/contact">Contact</Link></div>
      <div><h2>Legal</h2><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms of Use</Link><Link href="/cookies">Cookie Policy</Link><Link href="/accessibility">Accessibility</Link></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} Course Compass. Made for South African students.</span><span>Guidance only. Always verify current requirements with the institution.</span></div>
  </footer>;
}
