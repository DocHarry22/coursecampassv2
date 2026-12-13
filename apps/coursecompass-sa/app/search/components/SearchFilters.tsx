"use client";

import { publishedFilters } from "@/app/courses/components/course-options";
import { defaultCourseSearchParams } from "@/lib/courses/course-service";
import { SlidersHorizontal, X } from "lucide-react";
import type { SearchFilters as SearchFilterValues } from "@/lib/search/search-types";
import { countActiveFilters, defaultSearchFilters } from "@/lib/search/search-utils";

import {fieldLabel,type DiscoveryRow} from "@/lib/catalogue/discovery";
interface SearchFiltersProps {
  coverage:DiscoveryRow[];
  filters: SearchFilterValues;
  mobileOpen: boolean;
  moreOpen: boolean;
  onChange: (filters: SearchFilterValues) => void;
  onMobileOpenChange: (open: boolean) => void;
  onMoreOpenChange: (open: boolean) => void;
}

function FilterFields({ coverage,filters, onChange, includeMore }: { coverage:DiscoveryRow[];filters: SearchFilterValues; onChange: (filters: SearchFilterValues) => void; includeMore: boolean }) {
  const values = (key:"province"|"field"|"studyMode",current:string) => [...new Set([...coverage.map(r=>key==="field"?fieldLabel(r.field):key==="studyMode"?r.studyMode[0].toUpperCase()+r.studyMode.slice(1):r.province),current].filter(Boolean))].sort();
  const shared = publishedFilters(coverage,{...defaultCourseSearchParams,institution:filters.institution??"",
    campus:filters.campus??"",intake:filters.intake??"",qualification:filters.qualification??"",aps:filters.aps});
  const controls = shared.filter(f=>["institution","aps","campus","intake","qualification"].includes(f.key));
  return <>
    {controls.map(({key,options,label,disabled})=>{
      if (key!=="institution" && key!=="aps" && key!=="campus" && key!=="intake" && key!=="qualification") return null;
      const legacy = key==="aps" && !filters.institution && !!filters.aps;
      if (legacy) return <label key={key}><span>Saved APS minimum</span><select value={filters.aps} onChange={()=>onChange({...filters,aps:""})}>
        <option value="">Clear minimum</option><option value={filters.aps}>{filters.aps}+</option>
      </select></label>;
      return <label key={key}><span>{label}</span><select disabled={disabled} value={filters[key]??""}
        onChange={e=>onChange({...filters,[key]:e.target.value,...(key==="institution"?{aps:""}:{})})}>
        {options.map(([v,title])=><option key={v} value={v}>{title}</option>)}
      </select></label>
    })}
    <label><span>Province</span><select aria-label="Province or location" value={filters.province} onChange={(event) => onChange({ ...filters, province: event.target.value })}>{["",...values("province",filters.province)].map((province) => <option key={province || "all"} value={province}>{province || "All Provinces"}</option>)}</select></label>
    <label><span>Study field</span><select aria-label="Study field" value={filters.field} onChange={(event) => onChange({ ...filters, field: event.target.value })}><option value="">All Fields</option>{values("field",filters.field).map(f=><option key={f}>{f}</option>)}</select></label>
    <label><span>Level</span><select aria-label="Qualification level" value={filters.qualificationLevel} onChange={(event) => onChange({ ...filters, qualificationLevel: event.target.value as SearchFilterValues["qualificationLevel"] })}><option value="">Any Level</option><option>Undergraduate</option><option>Vocational</option>{filters.qualificationLevel==="Postgraduate" && <option>Postgraduate</option>}</select></label>
    {includeMore ? <>
      <label><span>Study mode</span><select aria-label="Study mode" value={filters.studyMode} onChange={(event) => onChange({ ...filters, studyMode: event.target.value })}><option value="">Any Mode</option>{values("studyMode",filters.studyMode).map(f=><option key={f}>{f}</option>)}</select></label>
      <label><span>Maximum fees</span><select aria-label="Maximum fees" value={filters.maximumFees} onChange={(event) => onChange({ ...filters, maximumFees: event.target.value as SearchFilterValues["maximumFees"] })}><option value="">Any Fees</option><option value="40000">Up to R40,000</option><option value="60000">Up to R60,000</option><option value="80000">Up to R80,000</option><option value="100000">Up to R100,000</option></select></label>
      <label><span>Deadline before</span><input aria-label="Application deadline" type="date" value={filters.deadline} onChange={(event) => onChange({ ...filters, deadline: event.target.value })} /></label>
    </> : null}
  </>;
}

export function SearchFilters({ coverage,filters, mobileOpen, moreOpen, onChange, onMobileOpenChange, onMoreOpenChange }: SearchFiltersProps) {
  const count = countActiveFilters(filters);
  const clear = () => onChange({ ...defaultSearchFilters, contentType: filters.contentType });
  return <>
    <div className="search-filter-mobile-bar"><button onClick={() => onMobileOpenChange(true)} type="button"><SlidersHorizontal size={18} />Filters{count ? <span>{count}</span> : null}</button>{count ? <button onClick={clear} type="button">Clear all</button> : null}</div>
    <section className="search-filters cc-card" aria-label="Advanced search filters">
      <div className="search-filter-grid"><FilterFields coverage={coverage} filters={filters} includeMore={moreOpen} onChange={onChange} /></div>
      <div className="search-filter-actions"><button onClick={() => onMoreOpenChange(!moreOpen)} type="button"><SlidersHorizontal size={15} />{moreOpen ? "Fewer filters" : "More filters"}{count ? <span>{count}</span> : null}</button>{count ? <button onClick={clear} type="button">Clear filters</button> : null}</div>
    </section>
    {mobileOpen ? <div className="search-filter-sheet" role="dialog" aria-modal="true" aria-label="Search filters"><button className="search-filter-scrim" aria-label="Close filters" onClick={() => onMobileOpenChange(false)} /><div><header><div><strong>Filter results</strong><span>{count} active</span></div><button aria-label="Close filters" onClick={() => onMobileOpenChange(false)}><X size={21} /></button></header><div className="search-filter-sheet-fields"><FilterFields coverage={coverage} filters={filters} includeMore onChange={onChange} /></div><footer><button onClick={clear} type="button">Clear all</button><button onClick={() => onMobileOpenChange(false)} type="button">Show results</button></footer></div></div> : null}
  </>;
}
