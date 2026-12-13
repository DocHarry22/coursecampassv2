"use client";
import {learnerStorage} from "@/lib/access/storage";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import type { RecentSearch, SavedSearch, SearchFilters, SearchSort, SearchSuggestion } from "@/lib/search/search-types";
import { initialRecentSearches } from "@/lib/search/search-data";
import { getFeaturedOpportunities, getSearchResults, getSearchSuggestions, getTopInstitutions, getTrendingSearches } from "@/lib/search/search-service";
import { addRecentSearch, buildSearchUrl, defaultSearchFilters, filtersFromSearchParams, sanitizeSearchTerm, toggleBookmarkIds } from "@/lib/search/search-utils";
import { StudentSearchShell } from "./components/StudentSearchShell";
import { SearchHero } from "./components/SearchHero";
import { SearchFilters as SearchFilterBar } from "./components/SearchFilters";
import { CourseResults } from "./components/SearchResults";
import { FeaturedBursariesCard, RecentSearches, SavedSearchesCard, Toast, TopInstitutionsCard, TrendingSearches } from "./components/SearchSidePanels";
import { SaveSearchModal } from "./components/SaveSearchModal";

const storageKeys = {
  recent: "coursecompass:recent-searches",
  savedSearches: "coursecompass:saved-searches",
  courseBookmarks: "coursecompass:course-bookmarks",
  institutionBookmarks: "coursecompass:institution-bookmarks",
  opportunityBookmarks: "coursecompass:opportunity-bookmarks",
} as const;

function readStoredArray<T>(key: string): T[] {
  try {
    const value = learnerStorage().getItem(key);
    return value ? JSON.parse(value) as T[] : [];
  } catch { return []; }
}

function writeStoredArray<T>(key: string, items: readonly T[]): void {
  learnerStorage().setItem(key, JSON.stringify(items));
}

function validSort(value: string | null): SearchSort {
  return ["relevance", "aps", "fees", "deadline", "institution"].includes(value ?? "") ? value as SearchSort : "relevance";
}

export function SearchClient({ signedInUser }: { signedInUser: { displayName: string; email: string; role: string } }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } }));
  return <QueryClientProvider client={queryClient}><SearchExperience signedInUser={signedInUser} /></QueryClientProvider>;
}

function SearchExperience({ signedInUser }: { signedInUser: { displayName: string; email: string; role: string } }) {
  const searchParams = useSearchParams();
  const initialQuery = sanitizeSearchTerm(searchParams.get("q") ?? "");
  const [query, setQuery] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<SearchFilters>(() => filtersFromSearchParams(new URLSearchParams(searchParams.toString())));
  const [sort, setSort] = useState<SearchSort>(() => validSort(searchParams.get("sort")));
  const [visibleCount, setVisibleCount] = useState(5);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [courseBookmarks, setCourseBookmarks] = useState<Set<string>>(new Set());
  const [institutionBookmarks, setInstitutionBookmarks] = useState<Set<string>>(new Set());
  const [opportunityBookmarks, setOpportunityBookmarks] = useState<Set<string>>(new Set());
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const [filtersMobileOpen, setFiltersMobileOpen] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedRecent = readStoredArray<RecentSearch>(storageKeys.recent);
      if (storedRecent.length) setRecentSearches(storedRecent);
      else {
        const now = Date.now();
        setRecentSearches(initialRecentSearches.map((item, index) => ({ query: item, searchedAt: new Date(now - Math.min(index, 2) * 86_400_000).toISOString() })));
      }
      setSavedSearches(readStoredArray<SavedSearch>(storageKeys.savedSearches));
      setCourseBookmarks(new Set(readStoredArray<string>(storageKeys.courseBookmarks)));
      setInstitutionBookmarks(new Set(readStoredArray<string>(storageKeys.institutionBookmarks)));
      setOpportunityBookmarks(new Set(readStoredArray<string>(storageKeys.opportunityBookmarks)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => setDebouncedQuery(query), 280); return () => window.clearTimeout(timer); }, [query]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 3200); return () => window.clearTimeout(timer); }, [toast]);

  const resultsQuery = useQuery({ queryKey: ["course-search", submittedQuery, filters, sort], queryFn: () => getSearchResults({ query: submittedQuery, filters, sort }) });
  const suggestionsQuery = useQuery({ queryKey: ["search-suggestions", debouncedQuery], queryFn: () => getSearchSuggestions(debouncedQuery), enabled: debouncedQuery.length >= 2 });
  const trendingQuery = useQuery({ queryKey: ["search-trending"], queryFn: getTrendingSearches });
  const institutionsQuery = useQuery({ queryKey: ["top-institutions"], queryFn: getTopInstitutions });
  const opportunitiesQuery = useQuery({ queryKey: ["featured-opportunities"], queryFn: getFeaturedOpportunities });
  const suggestions = suggestionsQuery.data ?? [];

  const syncUrl = useCallback((nextQuery: string, nextFilters: SearchFilters, nextSort: SearchSort) => {
    window.history.replaceState(window.history.state, "", buildSearchUrl(nextQuery, nextFilters, nextSort));
  }, []);

  function submitSearch(value = query) {
    const clean = sanitizeSearchTerm(value);
    setQuery(clean);
    setSubmittedQuery(clean);
    setSuggestionsOpen(false);
    setActiveSuggestion(-1);
    setVisibleCount(5);
    syncUrl(clean, filters, sort);
    if (clean) setRecentSearches((current) => { const next = addRecentSearch(current, clean); writeStoredArray(storageKeys.recent, next); return next; });
  }

  function changeFilters(next: SearchFilters) {
    setFilters(next);
    setVisibleCount(5);
    syncUrl(submittedQuery, next, sort);
  }

  function changeSort(next: SearchSort) {
    setSort(next);
    setVisibleCount(5);
    syncUrl(submittedQuery, filters, next);
  }

  function chooseSuggestion(suggestion: SearchSuggestion) { submitSearch(suggestion.query); }
  function runQuickSearch(value: string) { setQuery(value); submitSearch(value); }
  function clearFilters() { setQuery("");setSubmittedQuery("");setFilters(defaultSearchFilters);setVisibleCount(5);syncUrl("",defaultSearchFilters,sort); }
  function clearRecent() { setRecentSearches([]); writeStoredArray(storageKeys.recent, []); setToast({ message: "Recent searches cleared", tone: "success" }); }

  function toggleBookmark(kind: "course" | "institution" | "opportunity", id: string, title: string) {
    const config = kind === "course" ? [courseBookmarks, setCourseBookmarks, storageKeys.courseBookmarks] as const : kind === "institution" ? [institutionBookmarks, setInstitutionBookmarks, storageKeys.institutionBookmarks] as const : [opportunityBookmarks, setOpportunityBookmarks, storageKeys.opportunityBookmarks] as const;
    const [current, setter, key] = config;
    const removing = current.has(id);
    const next = new Set(toggleBookmarkIds([...current], id));
    setter(next);
    writeStoredArray(key, [...next]);
    setToast({ message: removing ? `${title} removed from bookmarks` : `${title} saved to bookmarks`, tone: "success" });
  }

  function saveSearch(savedSearch: SavedSearch) {
    try {
      const next = [savedSearch, ...savedSearches.filter((item) => item.id !== savedSearch.id)].slice(0, 20);
      setSavedSearches(next);
      writeStoredArray(storageKeys.savedSearches, next);
      setToast({ message: `“${savedSearch.name}” saved on this device`, tone: "success" });
    } catch { setToast({ message: "The search could not be saved on this device.", tone: "error" }); }
  }

  function openSavedSearch(savedSearch: SavedSearch) {
    setQuery(savedSearch.query);
    setSubmittedQuery(savedSearch.query);
    setFilters({ ...savedSearch.filters, contentType: "courses" });
    setVisibleCount(5);
    syncUrl(savedSearch.query, { ...savedSearch.filters, contentType: "courses" }, sort);
  }

  function removeSavedSearch(id: string) {
    const next = savedSearches.filter((item) => item.id !== id);
    setSavedSearches(next);
    writeStoredArray(storageKeys.savedSearches, next);
    setToast({ message: "Saved search removed", tone: "success" });
  }

  const errorMessage = resultsQuery.error instanceof Error ? resultsQuery.error.message : resultsQuery.isError ? "Search is unavailable." : "";
  const resultCourses = useMemo(() => resultsQuery.data?.courses ?? [], [resultsQuery.data]);

  return <StudentSearchShell signedInUser={signedInUser}>
    <SearchHero hasOnline={!!resultsQuery.data?.coverage.some(r=>["online","hybrid"].includes(r.studyMode))} activeSuggestion={activeSuggestion} filters={filters} onDismissSuggestions={() => setSuggestionsOpen(false)} onFiltersChange={changeFilters} onQueryChange={(value) => { setQuery(value); setSuggestionsOpen(value.length >= 2); setActiveSuggestion(-1); }} onSubmit={() => submitSearch()} onSuggestionMove={setActiveSuggestion} onSuggestionSelect={chooseSuggestion} query={query} suggestions={suggestions} suggestionsOpen={suggestionsOpen && !suggestionsQuery.isFetching} />
    <div className="search-page-grid">
      <aside className="search-left-column"><RecentSearches items={recentSearches} onClear={clearRecent} onSearch={runQuickSearch} /><TrendingSearches items={trendingQuery.data ?? []} onSearch={runQuickSearch} onViewAll={() => setToast({ message: "Showing the five fastest-growing South African education searches", tone: "success" })} /><SavedSearchesCard items={savedSearches} onCreate={() => setSaveModalOpen(true)} onOpen={openSavedSearch} onRemove={removeSavedSearch} /></aside>
      <div className="search-centre-column"><SearchFilterBar coverage={resultsQuery.data?.coverage??[]} filters={filters} mobileOpen={filtersMobileOpen} moreOpen={moreFiltersOpen} onChange={changeFilters} onMobileOpenChange={setFiltersMobileOpen} onMoreOpenChange={setMoreFiltersOpen} /><CourseResults bookmarks={courseBookmarks} courses={resultCourses} error={errorMessage} loading={resultsQuery.isPending || resultsQuery.isFetching} onBookmark={(id, title) => toggleBookmark("course", id, title)} onClear={clearFilters} onLoadMore={() => setVisibleCount((count) => count + 5)} onRetry={() => void resultsQuery.refetch()} onShowAll={() => setVisibleCount(resultCourses.length)} onSortChange={changeSort} sort={sort} total={resultsQuery.data?.total ?? 0} visibleCount={visibleCount} /></div>
      <aside className="search-right-column"><TopInstitutionsCard bookmarks={institutionBookmarks} institutions={institutionsQuery.data ?? []} onBookmark={(id, title) => toggleBookmark("institution", id, title)} /><FeaturedBursariesCard bookmarks={opportunityBookmarks} onBookmark={(id, title) => toggleBookmark("opportunity", id, title)} opportunities={opportunitiesQuery.data ?? []} /></aside>
    </div>
    <SaveSearchModal filters={filters} onClose={() => setSaveModalOpen(false)} onSave={saveSearch} open={saveModalOpen} query={submittedQuery || query} />
    {toast ? <Toast message={toast.message} onDismiss={() => setToast(null)} tone={toast.tone} /> : null}
  </StudentSearchShell>;
}
