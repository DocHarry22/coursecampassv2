import type { Metadata } from "next";
import Link from "next/link";
import { chatGPTSignInPath, getChatGPTUser } from "../chatgpt-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to save academic profiles, favourite pathways and application progress.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await getChatGPTUser();
  const { status } = await searchParams;
  return (
    <section className="section-shell auth-shell">
      <div className="auth-card">
        <span className="section-number">YOUR COURSECOMPASS ACCOUNT</span>
        <h1>{user ? "You’re signed in." : "Keep your study plan moving."}</h1>
        {status === "suspended" ? <div className="error-summary" role="alert">This CourseCompass account is suspended. Contact an administrator if you believe this is an error.</div> : null}
        <p>{user ? `Continue as ${user.displayName} to see your saved profiles, career options and application tracker.` : "Sign in securely with ChatGPT. CourseCompass does not receive your password—only your verified email and optional display name."}</p>
        <div className="auth-benefits">
          <div><strong>Save academic profiles</strong><span>Update marks and compare how your options change.</span></div>
          <div><strong>Track applications</strong><span>Keep programme status, notes and document checklists together.</span></div>
          <div><strong>Stay in control</strong><span>Export or delete your CourseCompass data from account settings.</span></div>
        </div>
        <Link className="button button-primary button-large" href={user ? "/dashboard" : chatGPTSignInPath("/dashboard")}>
          {user ? "Open my dashboard" : "Sign in with ChatGPT"} <span aria-hidden="true">↗</span>
        </Link>
        <p className="helper-text">Public APS, career and programme tools remain available without an account.</p>
      </div>
    </section>
  );
}
