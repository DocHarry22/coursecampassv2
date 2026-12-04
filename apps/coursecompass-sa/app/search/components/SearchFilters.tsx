"use client";

import { SlidersHorizontal, X } from "lucide-react";
import type { SearchFilters as SearchFilterValues } from "@/lib/search/search-types";
import { countActiveFilters, defaultSearchFilters } from "@/lib/search/search-utils";

interface SearchFiltersProps {
  filters: SearchFilterValues;
  mobileOpen: boolean;
  moreOpen: boolean;
  onChange: (filters: SearchFilterValues) => void;
  onMobileOpenChange: (open: boolean) => void;
  onMoreOpenChange: (open: boolean) => void;
}

const provinces = ["", "Gauteng", "Western Cape", "KwaZulu-Natal", "Eastern Cape", "Free State", "Limpopo", "Mpumalanga", "North West", "Northern Cape"];

function FilterFields({ filters, onChange, includeMore }: { filters: SearchFilterValues; onChange: (filters: SearchFilterValues) => void; includeMore: boolean }) {
  return <>
    <label><span>Listed APS minimum</span><select aria-label="Listed programme APS minimum" value={filters.aps} onChange={(event) => onChange({ ...filters, aps: event.target.value as SearchFilterValues["aps"] })}><option value="">Any APS</option>{[20,25,30,35,40].map((value) => <option key={value} value={value}>{value}+</option>)}</select></label>
    <label><span>Province</span><select aria-label="Province or location" value={filters.province} onChange={(event) => onChange({ ...filters, province: event.target.value })}>{provinces.map((province) => <option key={province || "all"} value={province}>{province || "All Provinces"}</option>)}</select></label>
    <label><span>Study field</span><select aria-label="Study field" value={filters.field} onChange={(event) => onChange({ ...filters, field: event.target.value })}><option value="">All Fields</option><option>Computer Science</option><option>Data Science</option><option>Information Technology</option><option>Software Engineering</option><option>Engineering</option><option>Mathematics</option></select></label>
    <label><span>Qualification</span><select aria-label="Qualification level" value={filters.qualificationLevel} onChange={(event) => onChange({ ...filters, qualificationLevel: event.target.value as SearchFilterValues["qualificationLevel"] })}><option value="">Any Level</option><option>Undergraduate</option><option>Postgraduate</option></select></label>
    {includeMore ? <>
      <label><span>Study mode</span><select aria-label="Study mode" value={filters.studyMode} onChange={(event) => onChange({ ...filters, studyMode: event.target.value })}><option value="">Any Mode</option><option>Full-time</option><option>Part-time</option><option>Online</option><option>Hybrid</option></select></label>
      <label><span>Maximum fees</span><select aria-label="Maximum fees" value={filters.maximumFees} onChange={(event) => onChange({ ...filters, maximumFees: event.target.value as SearchFilterValues["maximumFees"] })}><option value="">Any Fees</option><option value="40000">Up to R40,000</option><option value="60000">Up to R60,000</option><option value="80000">Up to R80,000</option><option value="100000">Up to R100,000</option></select></label>
      <label><span>Deadline before</span><input aria-label="Application deadline" type="date" value={filters.deadline} onChange={(event) => onChange({ ...filters, deadline: event.target.value })} /></label>
    </> : null}
  </>;
}

export function SearchFilters({ filters, mobileOpen, moreOpen, onChange, onMobileOpenChange, onMoreOpenChange }: SearchFiltersProps) {
  const count = countActiveFilters(filters);
  const clear = () => onChange({ ...defaultSearchFilters, contentType: filters.contentType });
  return <>
    <div className="search-filter-mobile-bar"><button onClick={() => onMobileOpenChange(true)} type="button"><SlidersHorizontal size={18} />Filters{count ? <span>{count}</span> : null}</button>{count ? <button onClick={clear} type="button">Clear all</button> : null}</div>
    <section className="search-filters cc-card" aria-label="Advanced search filters">
      <div className="search-filter-grid"><FilterFields filters={filters} includeMore={moreOpen} onChange={onChange} /></div>
      <div className="search-filter-actions"><button onClick={() => onMoreOpenChange(!moreOpen)} type="button"><SlidersHorizontal size={15} />{moreOpen ? "Fewer filters" : "More filters"}{count ? <span>{count}</span> : null}</button>{count ? <button onClick={clear} type="button">Clear filters</button> : null}</div>
    </section>
    {mobileOpen ? <div className="search-filter-sheet" role="dialog" aria-modal="true" aria-label="Search filters"><button className="search-filter-scrim" aria-label="Close filters" onClick={() => onMobileOpenChange(false)} /><div><header><div><strong>Filter results</strong><span>{count} active</span></div><button aria-label="Close filters" onClick={() => onMobileOpenChange(false)}><X size={21} /></button></header><div className="search-filter-sheet-fields"><FilterFields filters={filters} includeMore onChange={onChange} /></div><footer><button onClick={clear} type="button">Clear all</button><button onClick={() => onMobileOpenChange(false)} type="button">Show results</button></footer></div></div> : null}
  </>;
}
