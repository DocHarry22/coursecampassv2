"use client";
import { useState } from "react";
import Link from "next/link";
import { matchesRoute,type DiscoveryRow } from "@/lib/catalogue/discovery";
import { defaultCourseSearchParams,sanitizeCourseSearch } from "@/lib/courses/course-service";
import { publishedFilters } from "@/app/courses/components/course-options";

export function StudySearch({rows}:{rows:DiscoveryRow[]}) {
  const [filters,setFilters] = useState(defaultCourseSearchParams);
  const matches = rows.filter(row=>matchesRoute(row,{...filters,query:sanitizeCourseSearch(filters.query)}));
  const choices = publishedFilters(rows,filters).filter(f=>["field","province","institution"].includes(f.key));
  return <form action="/courses" method="get" className="study-search" role="search" aria-label="Search published offerings">
    <label>Course, code or location<input name="q" type="search" maxLength={120} placeholder="Try nursing or Okiep" value={filters.query} onChange={e=>setFilters({...filters,query:e.target.value})}/></label>
    <div>{choices.map(f=><label key={f.key}>{f.label}<select name={f.key} value={filters[f.key]} onChange={e=>setFilters({...filters,[f.key]:e.target.value})}>
      {f.options.map(([v,label])=><option key={v} value={v}>{label}</option>)}
    </select></label>)}</div>
    <div className="study-actions"><button className="button button-primary" type="submit">Show results</button>
      <span role="status">{matches.length} {matches.length===1?"match":"matches"}</span>
      <button type="button" onClick={()=>setFilters(defaultCourseSearchParams)}>Reset</button>
    </div>
    {!matches.length && <p>No published match here. <Link href="/product/career-guidance#route-advice">Check alternative routes and sources</Link></p>}
  </form>;
}
