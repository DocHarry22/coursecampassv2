"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import type { CourseSearchParams, CourseSuggestion } from "@/lib/courses/course-types";
import { type Filters, sortOptions } from "./course-options";

interface SearchPanelProps {
  filters: Filters;
  params: CourseSearchParams;
  queryInput: string;
  suggestions: CourseSuggestion[];
  suggestionsLoading: boolean;
  onQueryInput: (value: string) => void;
  onSearch: (value?: string) => void;
  onChange: (patch: Partial<CourseSearchParams>) => void;
  onClear: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

function FilterControls({ filters:filterDefinitions, params, onChange, includeSort = true }: { filters:Filters; params: CourseSearchParams; onChange: (patch: Partial<CourseSearchParams>) => void; includeSort?: boolean }) {
  return <div className="courses-filter-grid">
    {filterDefinitions.map((filter) => <label className={filter.key === "institution" ? "course-institution-filter" : undefined} key={filter.key}><span>{filter.label}</span><select disabled={filter.disabled} value={params[filter.key]} onChange={(event) => onChange({ [filter.key]: event.target.value, ...(filter.key === "institution" ? {aps:""} : {}), page: 1 })}>{filter.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>)}
    {includeSort ? <label><span>Sort By</span><select value={params.sort} onChange={(event) => onChange({ sort: event.target.value, page: 1 })}>{sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label> : null}
  </div>;
}

export function CourseSearchPanel(props: SearchPanelProps) {
  const { params, queryInput, suggestions, suggestionsLoading, onQueryInput, onSearch, onChange, onClear, mobileOpen, onMobileOpenChange } = props;
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const activeCount = [params.query,...props.filters.map(f=>params[f.key])].filter(Boolean).length;

  useEffect(() => {
    const listener = (event: MouseEvent) => { if (!rootRef.current?.contains(event.target as Node)) setSuggestionsOpen(false); };
    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, []);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (mobileOpen && !dialog.open) dialog.showModal();
    if (!mobileOpen && dialog.open) dialog.close();
  }, [mobileOpen]);

  const grouped = useMemo(() => {
    const groups = new Map<string, CourseSuggestion[]>();
    suggestions.forEach((item) => groups.set(item.group, [...(groups.get(item.group) ?? []), item]));
    return groups;
  }, [suggestions]);

  function chooseSuggestion(item: CourseSuggestion) {
    onQueryInput(item.query);
    if (item.field) onChange({ field: item.field, query: "", page: 1 });
    else onSearch(item.query);
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setSuggestionsOpen(false); setActiveSuggestion(-1); return; }
    if (!suggestionsOpen || !suggestions.length) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActiveSuggestion((index) => (index + 1) % suggestions.length); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActiveSuggestion((index) => index <= 0 ? suggestions.length - 1 : index - 1); }
    if (event.key === "Enter" && activeSuggestion >= 0) { event.preventDefault(); chooseSuggestion(suggestions[activeSuggestion]); }
  }

  return <section className="courses-search-card cc-card" aria-label="Search and filter courses">
    <div className="courses-search-row" ref={rootRef}>
      <form role="search" onSubmit={(event) => { event.preventDefault(); setSuggestionsOpen(false); onSearch(); }}>
        <Search size={18} />
        <label className="sr-only" htmlFor="course-search">Search courses</label>
        <input id="course-search" role="combobox" autoComplete="off" placeholder="Search for courses, keywords or institutions..." value={queryInput} onChange={(event) => { onQueryInput(event.target.value); setSuggestionsOpen(event.target.value.trim().length >= 2); setActiveSuggestion(-1); }} onFocus={() => setSuggestionsOpen(queryInput.trim().length >= 2)} onKeyDown={handleKeyDown} aria-autocomplete="list" aria-controls="course-suggestions" aria-expanded={suggestionsOpen} />
        {queryInput ? <button className="courses-clear-search" aria-label="Clear course search" type="button" onClick={() => { onQueryInput(""); onSearch(""); }}><X size={16} /></button> : null}
        <button className="courses-search-button" type="submit">Search</button>
      </form>
      {suggestionsOpen ? <div className="courses-suggestions" id="course-suggestions" role="listbox" aria-label="Course search suggestions">{suggestionsLoading ? <div className="courses-suggestion-loading">Finding suggestions…</div> : suggestions.length ? [...grouped.entries()].map(([group, items]) => <div key={group}><strong>{group}</strong>{items.map((item) => { const index = suggestions.indexOf(item); return <button className={index === activeSuggestion ? "is-active" : ""} key={item.id} role="option" aria-selected={index === activeSuggestion} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseSuggestion(item)}><Search size={14} />{item.label}</button>; })}</div>) : <div className="courses-suggestion-loading">No suggestions yet</div>}</div> : null}
      <button className="courses-mobile-filter-button" onClick={() => onMobileOpenChange(true)} type="button"><SlidersHorizontal size={18} /> Filters {activeCount ? <span>{activeCount}</span> : null}</button>
    </div>
    <div className="courses-desktop-filters"><FilterControls filters={props.filters} params={params} onChange={onChange} /></div>
    <p className="helper-text">Choose an institution to filter by its APS. Trades use provider entry rules.</p><ActiveCourseFilters filters={props.filters} params={params} onChange={onChange} onClear={onClear} />
    <dialog className="courses-filter-dialog" ref={dialogRef} onCancel={(event) => { event.preventDefault(); onMobileOpenChange(false); }} onClose={() => onMobileOpenChange(false)} aria-labelledby="mobile-course-filters-title">
      <div className="courses-dialog-heading"><div><Filter size={19} /><h2 id="mobile-course-filters-title">Filter courses</h2></div><button aria-label="Close filters" onClick={() => onMobileOpenChange(false)}><X size={20} /></button></div>
      <FilterControls filters={props.filters} params={params} onChange={onChange} />
      <div className="courses-dialog-actions"><button type="button" onClick={onClear}>Clear all</button><button type="button" onClick={() => onMobileOpenChange(false)}>Show results</button></div>
    </dialog>
  </section>;
}

export function ActiveCourseFilters({ filters:filterDefinitions, params, onChange, onClear }: { filters:Filters; params: CourseSearchParams; onChange: (patch: Partial<CourseSearchParams>) => void; onClear: () => void }) {
  const filters = [
    params.query ? { key: "query", label: `“${params.query}”` } : null,
    ...filterDefinitions.map((item) => params[item.key] ? { key: item.key, label: item.options.find(([v])=>v===params[item.key])?.[1] ?? params[item.key] } : null),
  ].filter(Boolean) as Array<{ key: keyof CourseSearchParams; label: string }>;
  if (!filters.length) return null;
  return <div className="courses-active-filters" aria-label={`${filters.length} active filters`}><span>{filters.length} active</span>{filters.map((filter) => <button key={filter.key} onClick={() => onChange({ [filter.key]: "", ...(filter.key==="institution"?{aps:""}:{}), page: 1 })}>{filter.label}<X size={13} aria-hidden="true" /></button>)}<button className="courses-clear-all" onClick={onClear}>Clear all filters</button></div>;
}
