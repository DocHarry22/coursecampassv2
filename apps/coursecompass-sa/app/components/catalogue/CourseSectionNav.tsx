"use client";
import { useEffect, useRef, useState } from "react";
const sections = [["overview", "Overview"], ["entry-requirements", "Entry requirements"], ["check-my-fit", "Check my fit"], ["fees-funding", "Fees & funding"], ["applications", "Applications"], ["sources", "Sources"]] as const;
export function CourseSectionNav() {
  const [active, setActive] = useState<string>("overview");
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current, root = nav?.closest<HTMLElement>(".cc-course-page"), header = document.querySelector<HTMLElement>(".site-header");
    if (!nav || !root) return;
    let scheduled = false;
    const update = () => {
      const headerHeight = header?.getBoundingClientRect().height ?? 76;
      root.style.setProperty("--course-header-height", `${headerHeight}px`);
      const offset = headerHeight + nav.getBoundingClientRect().height + 44;
      let current: string = "overview";
      for (const [id] of sections) if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= offset) current = id;
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) current = "sources";
      setActive(current); scheduled = false;
    };
    const onScroll = () => { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } };
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    if (header) observer?.observe(header);
    observer?.observe(nav);
    window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", update); update();
    return () => { observer?.disconnect(); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", update); };
  }, []);
  return <nav ref={navRef} className="cc-course-section-nav" aria-label="Course sections"><div className="cc-course-shell">{sections.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={() => setActive(id)}>{label}</a>)}</div></nav>;
}
