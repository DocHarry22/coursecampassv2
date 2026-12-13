"use client";

import Link from "next/link";
import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { BriefcaseBusiness, Building2, GraduationCap, Search, Star, Wifi, X } from "lucide-react";
import type { SearchFilters, SearchSuggestion } from "@/lib/search/search-types";

interface SearchHeroProps {
  hasOnline:boolean;
  query: string;
  filters: SearchFilters;
  suggestions: SearchSuggestion[];
  suggestionsOpen: boolean;
  activeSuggestion: number;
  onQueryChange: (value: string) => void;
  onFiltersChange: (filters: SearchFilters) => void;
  onSubmit: () => void;
  onSuggestionSelect: (suggestion: SearchSuggestion) => void;
  onSuggestionMove: (index: number) => void;
  onDismissSuggestions: () => void;
}

function Highlight({ value, query }: { value: string; query: string }) {
  const index = value.toLowerCase().indexOf(query.toLowerCase());
  if (!query || index < 0) return <>{value}</>;
  return <>{value.slice(0, index)}<mark>{value.slice(index, index + query.length)}</mark>{value.slice(index + query.length)}</>;
}

export function SearchHero({ hasOnline,query, filters, suggestions, suggestionsOpen, activeSuggestion, onQueryChange, onFiltersChange, onSubmit, onSuggestionSelect, onSuggestionMove, onDismissSuggestions }: SearchHeroProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onPointerDown(event: PointerEvent) { if (!wrapperRef.current?.contains(event.target as Node)) onDismissSuggestions(); }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [onDismissSuggestions]);

  function submit(event: FormEvent) { event.preventDefault(); onSubmit(); }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!suggestionsOpen || !suggestions.length) return;
    if (event.key === "ArrowDown") { event.preventDefault(); onSuggestionMove((activeSuggestion + 1) % suggestions.length); }
    if (event.key === "ArrowUp") { event.preventDefault(); onSuggestionMove(activeSuggestion <= 0 ? suggestions.length - 1 : activeSuggestion - 1); }
    if (event.key === "Enter" && activeSuggestion >= 0) { event.preventDefault(); onSuggestionSelect(suggestions[activeSuggestion]); }
    if (event.key === "Escape") { event.preventDefault(); onDismissSuggestions(); }
  }

  const directories = [
    { href: "/institutions", label: "Institutions", icon: Building2 },
    { href: "/bursaries", label: "Scholarships", icon: Star },
    { href: "/careers", label: "Careers", icon: BriefcaseBusiness },
  ];

  return <section className="search-hero cc-card" aria-label="Search Course Compass">
    <div ref={wrapperRef} className="search-hero-control">
      <form onSubmit={submit} role="search">
        <label><Search size={24} /><input aria-activedescendant={activeSuggestion >= 0 ? `search-suggestion-${activeSuggestion}` : undefined} aria-autocomplete="list" aria-controls="search-suggestions" aria-expanded={suggestionsOpen} aria-label="Search courses by subject or institution" autoComplete="off" onChange={(event) => onQueryChange(event.target.value)} onKeyDown={onKeyDown} placeholder="Search courses, subjects or institutions..." role="combobox" value={query} />{query ? <button aria-label="Clear search" onClick={() => onQueryChange("")} type="button"><X size={18} /></button> : null}</label>
        <button className="search-submit" type="submit">Search</button>
      </form>
      {suggestionsOpen && suggestions.length ? <div className="search-suggestions" id="search-suggestions" role="listbox">{suggestions.map((suggestion, index) => <button aria-selected={activeSuggestion === index} className={activeSuggestion === index ? "is-active" : ""} id={`search-suggestion-${index}`} key={suggestion.id} onMouseEnter={() => onSuggestionMove(index)} onClick={() => onSuggestionSelect(suggestion)} role="option" type="button"><span>{suggestion.group}</span><strong><Highlight query={query} value={suggestion.label} /></strong></button>)}</div> : null}
    </div>
    <div className="search-category-row" aria-label="Course search and directories"><button aria-pressed="true" className="is-active" type="button"><GraduationCap size={16} />Courses</button>{directories.map((item) => <Link href={item.href} key={item.href}><item.icon size={16} />{item.label}</Link>)}<span className="search-chip-divider" />
      {(hasOnline || filters.online) && <button aria-pressed={filters.online} className={filters.online ? "is-active is-secondary" : "is-secondary"} onClick={() => onFiltersChange({ ...filters, online: !filters.online })} type="button"><Wifi size={15} />Online</button>}
      {(["Undergraduate", "Vocational"] as const).map((level) => <button aria-pressed={filters.qualificationLevel === level} className={filters.qualificationLevel === level ? "is-active is-secondary" : "is-secondary"} key={level} onClick={() => onFiltersChange({ ...filters, qualificationLevel: filters.qualificationLevel === level ? "" : level })} type="button"><GraduationCap size={15} />{level}</button>)}
    </div>
  </section>;
}
