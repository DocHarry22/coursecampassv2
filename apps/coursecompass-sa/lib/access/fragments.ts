// The browser can resolve a fragment before hydration while its plan is folded.
export function bindPlanLinks(win: Window, doc: Document) {
  let frame = 0;
  function reveal() {
    const id = win.location.hash.slice(1);
    if (!/^features?-[a-z_]+$/.test(id)) return;
    const target = doc.getElementById(id);
    const panel = target?.closest("details.pricing-feature-plan");
    if (!target || !panel) return;
    panel.setAttribute("open", "");
    target.tabIndex = -1;
    target.focus({preventScroll: true});
    target.scrollIntoView({block: "start", behavior: "instant"});
  }
  function schedule() {
    win.cancelAnimationFrame(frame);
    frame = win.requestAnimationFrame(reveal);
  }
  function repeat(event: MouseEvent) {
    const link = (event.target as Element | null)?.closest?.("a[href]");
    if (link && link.getAttribute("href") === win.location.hash) schedule();
  }
  const events = ["hashchange", "popstate", "pageshow"];
  events.forEach(name => win.addEventListener(name, schedule));
  doc.addEventListener("click", repeat);
  schedule();
  return () => {
    win.cancelAnimationFrame(frame);
    events.forEach(name => win.removeEventListener(name, schedule));
    doc.removeEventListener("click", repeat);
  };
}
