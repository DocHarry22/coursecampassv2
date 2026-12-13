"use client";
import Link from "next/link";

export default function PageError() {
  return (
    <section className="section-shell content-section" aria-labelledby="page-error-title">
      <h1 id="page-error-title">This page couldn’t load</h1>
      <p role="alert">Reload this page to try again.</p>
      <button className="button button-primary" type="button" onClick={() => window.location.reload()}>Reload page</button>
      {" "}
      <Link prefetch={false} className="button button-secondary" href="/">Go to homepage</Link>
    </section>
  );
}
