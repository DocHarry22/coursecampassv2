import { board } from "@/lib/deadlines/server";
import { StudyRoutes } from "@/app/components/catalogue/StudyRoutes";
import type { Metadata } from "next";
import { catalogueAccess } from "@/lib/access/catalogue";
import { ids } from "@/lib/access/policy";
import { toolAction } from "@/lib/access/tool-actions";
import { readFilters } from "./finder";
import { ToolFinder, type Actions } from "./ToolFinder";
import { getPublishedResources } from "@/lib/resources/published";
import { studyPacks } from "@/lib/resources/packs";
import { resourceLibraryHref } from "@/lib/resources/query";
import { workbookHref, workbookId } from "@/lib/resources/study";
import "./finder.css";

async function studySummary() {
  const items = await getPublishedResources().catch(() => null);
  if (!items) return null;
  const papers = items.filter(r => r.collection === "past-papers" && r.type === "Past paper set");
  const options = papers.flatMap(studyPacks);
  const paired = new Set(options.filter(o => o.documents.some(d => d.title.startsWith("Memo "))).map(o => o.resource.id)).size;
  const subjects = new Set(options.map(o => o.selection.subject)).size;
  const prospectuses = items.filter(r => r.collection === "prospectuses" && r.type === "Prospectus");
  const direct = prospectuses.filter(r => r.assets).length;
  const finder = items.some(r => r.id === workbookId && r.sourceUrl.startsWith("https:"));
  return {
    total: items.length, papers: papers.length, paired, subjects, prospectuses: prospectuses.length, direct,
    mapsMissing: options.some(o => o.maps), finder: finder ? workbookHref() : null,
    paperUrl: resourceLibraryHref({ collection: "past-papers", type: "Past paper set" }),
    prospectusUrl: resourceLibraryHref({ collection: "prospectuses", type: "Prospectus" }),
  };
}

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "All tools",
  description: "Check your APS, find courses and bursaries, get past papers and track applications.",
  alternates: { canonical: "/product" },
};

export default async function ProductPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") params.set(key, value);
  }
  const [access, study, dates] = await Promise.all([catalogueAccess(), studySummary(), board().then(b=>b.current).catch(()=>null)]);
  const actions = Object.fromEntries(ids.map(id => [id, toolAction(access, id)])) as Actions;
  const initial = readFilters(params);
  return <ToolFinder dates={dates} version={access.policy.version} study={study} routes={<StudyRoutes access={access} expanded={initial.goal==="study" || !!initial.q} />} actions={actions} signedIn={access.signedIn} degraded={!!access.degraded}
    simulation={access.simulation} initial={initial} />;
}
