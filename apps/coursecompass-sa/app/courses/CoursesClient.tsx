"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { WifiOff, X } from "lucide-react";
import { StudentSearchShell } from "@/app/search/components/StudentSearchShell";
import { fetchCatalogue, toCourse } from "@/lib/catalogue/client";
import { buildCoursesUrl, courseQueryKeys, defaultCourseSearchParams, getCourseStatistics, getCourseSuggestions, getCourses, getRecommendedCourseFields, getSavedCourseRecords, getTopCourseInstitutions, mapCourseServiceError, parseCourseSearchParams, removeSavedCourse, sanitizeCourseSearch, saveCourse } from "@/lib/courses/course-service";
import type { Course, CourseSearchParams, CourseView } from "@/lib/courses/course-types";
import { CourseSearchPanel } from "./components/CourseSearchPanel";
import { CourseCardSkeleton, CoursePagination, CourseResults, CourseResultsToolbar, CourseStatisticsSkeleton, CoursesEmptyState, CoursesErrorState, ResultsOfflineNotice } from "./components/CourseResults";
import { CourseSideCardsSkeleton, CourseStatisticsGrid, RecentlyViewedCoursesCard, RecommendedFieldsCard, TopCourseInstitutionsCard } from "./components/CourseSupportingCards";

const storageKeys = { saved: "coursecompass:course-bookmarks", recent: "coursecompass:recently-viewed-courses", view: "coursecompass:courses-view" } as const;
type SavedRecord = { id: string; itemId: string };

function readStoredIds(key: string): string[] {
  try { const value = window.localStorage.getItem(key); return value ? JSON.parse(value) as string[] : []; } catch { return []; }
}

function CoursesExperience({ signedInUser }: { signedInUser: { displayName: string; email: string; role: string } }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const resultsAnchor = useRef<HTMLDivElement>(null);
  const viewRestored = useRef(false);
  const [params, setParams] = useState<CourseSearchParams>(() => parseCourseSearchParams(new URLSearchParams(searchParams.toString())));
  const [queryInput, setQueryInput] = useState(params.query);
  const [debouncedInput, setDebouncedInput] = useState(params.query);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [toast, setToast] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const [online, setOnline] = useState(() => typeof navigator === "undefined" ? true : navigator.onLine);
  const hydrated = useSyncExternalStore(() => () => undefined, () => true, () => false);

  function updateParams(patch: Partial<CourseSearchParams>, scroll = false) {
    const next = { ...params, ...patch };
    setParams(next);
    router.replace(buildCoursesUrl(next), { scroll: false });
    if (patch.query !== undefined) setQueryInput(patch.query);
    if (patch.view) window.localStorage.setItem(storageKeys.view, patch.view);
    if (scroll) window.setTimeout(() => resultsAnchor.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  useEffect(() => { const timer = window.setTimeout(() => setDebouncedInput(queryInput), 260); return () => window.clearTimeout(timer); }, [queryInput]);
  useEffect(() => {
    const onOnline = () => setOnline(true); const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline); window.addEventListener("offline", onOffline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, []);
  useEffect(() => {
    if (viewRestored.current || searchParams.has("view")) return;
    viewRestored.current = true;
    const stored = window.localStorage.getItem(storageKeys.view);
    const timer = window.setTimeout(() => {
      if (stored !== "list") return;
      const next = { ...params, view: "list" as const };
      setParams(next);
      router.replace(buildCoursesUrl(next), { scroll: false });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [params, router, searchParams]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 3000); return () => window.clearTimeout(timer); }, [toast]);

  const identityQuery = useQuery({ queryKey: ["courses", "identity"], enabled: hydrated, retry: false, queryFn: async () => { const response = await fetch("/api/v1/me", { headers: { Accept: "application/json" } }); if (response.status === 401) return null; const body = await response.json() as { ok: boolean; data?: { user: { displayName: string; email: string; role: string } } }; return response.ok && body.ok ? body.data?.user ?? null : null; }, staleTime: 60_000 });
  const resolvedUser = identityQuery.data ?? signedInUser;
  const authenticated = Boolean(resolvedUser.email);
  const savedKey = [...courseQueryKeys.saved, authenticated] as const;
  const resultsQuery = useQuery({ queryKey: courseQueryKeys.list(params), queryFn: ({ signal }) => getCourses(params, signal), enabled: hydrated, staleTime: 60_000, placeholderData: (previous) => previous });
  const suggestionsQuery = useQuery({ queryKey: courseQueryKeys.suggestions(debouncedInput), queryFn: ({ signal }) => getCourseSuggestions(debouncedInput, signal), enabled: hydrated && debouncedInput.trim().length >= 2, staleTime: 5 * 60_000 });
  const savedQuery = useQuery({ queryKey: savedKey, queryFn: async (): Promise<SavedRecord[]> => authenticated ? getSavedCourseRecords() : readStoredIds(storageKeys.saved).map((itemId) => ({ id: `local-${itemId}`, itemId })), enabled: hydrated && !identityQuery.isPending, staleTime: 30_000 });
  const statisticsQuery = useQuery({ queryKey: [...courseQueryKeys.statistics, savedQuery.data?.length ?? "loading"], queryFn: ({ signal }) => getCourseStatistics(savedQuery.data?.length ?? 0, signal), enabled: hydrated && savedQuery.data !== undefined, staleTime: 60_000 });
  const fieldsQuery = useQuery({ queryKey: courseQueryKeys.fields, queryFn: ({ signal }) => getRecommendedCourseFields(signal), enabled: hydrated, staleTime: 5 * 60_000 });
  const institutionsQuery = useQuery({ queryKey: courseQueryKeys.institutions, queryFn: ({ signal }) => getTopCourseInstitutions(signal), enabled: hydrated, staleTime: 5 * 60_000 });
  const recentQuery = useQuery({ queryKey: ["courses", "recently-viewed"], queryFn: async () => { const ids = readStoredIds(storageKeys.recent); const records = (await fetchCatalogue()).map(toCourse); const selected = ids.map((id) => records.find((course) => course.id === id)).filter(Boolean) as Course[]; return selected.slice(0, 3); }, enabled: hydrated, staleTime: Infinity });

  const bookmarkMutation = useMutation({
    mutationFn: async ({ course, wasSaved, favouriteId }: { course: Course; wasSaved: boolean; favouriteId?: string }) => {
      if (authenticated) {
        if (wasSaved && favouriteId) { await removeSavedCourse(favouriteId); return { id: favouriteId, itemId: course.id, removed: true }; }
        const record = await saveCourse(course.id); return { ...record, removed: false };
      }
      const ids = new Set(readStoredIds(storageKeys.saved));
      if (wasSaved) ids.delete(course.id); else ids.add(course.id);
      window.localStorage.setItem(storageKeys.saved, JSON.stringify([...ids]));
      return { id: `local-${course.id}`, itemId: course.id, removed: wasSaved };
    },
    onMutate: async ({ course, wasSaved }) => {
      await queryClient.cancelQueries({ queryKey: savedKey });
      const previous = queryClient.getQueryData<SavedRecord[]>(savedKey) ?? [];
      queryClient.setQueryData<SavedRecord[]>(savedKey, wasSaved ? previous.filter((item) => item.itemId !== course.id) : [...previous, { id: `optimistic-${course.id}`, itemId: course.id }]);
      return { previous };
    },
    onError: (error, variables, context) => {
      queryClient.setQueryData(savedKey, context?.previous ?? []);
      setToast({ tone: "error", message: `${variables.course.title}: ${mapCourseServiceError(error)}` });
    },
    onSuccess: (result, variables) => {
      queryClient.setQueryData<SavedRecord[]>(savedKey, (current = []) => result.removed ? current.filter((item) => item.itemId !== variables.course.id) : [...current.filter((item) => item.itemId !== variables.course.id), { id: result.id, itemId: result.itemId }]);
      setToast({ tone: "success", message: result.removed ? `${variables.course.title} removed from saved courses` : `${variables.course.title} saved` });
    },
  });

  const savedRecords = useMemo(() => savedQuery.data ?? [], [savedQuery.data]);
  const savedIds = useMemo(() => new Set(savedRecords.map((item) => item.itemId)), [savedRecords]);
  const results = resultsQuery.data;

  function submitSearch(value = queryInput) { updateParams({ query: sanitizeCourseSearch(value), page: 1 }); }
  function clearFilters() { updateParams({ ...defaultCourseSearchParams, view: params.view, pageSize: params.pageSize }); }
  function toggleBookmark(course: Course) {
    if (bookmarkMutation.isPending) return;
    const record = savedRecords.find((item) => item.itemId === course.id);
    bookmarkMutation.mutate({ course, wasSaved: Boolean(record), favouriteId: record?.id });
  }
  function changeView(view: CourseView) { updateParams({ view }); }

  return <StudentSearchShell activeHref="/courses" greetingDescription="Explore study routes and confirm current details with each institution." greetingTitle={authenticated ? `Welcome, ${resolvedUser.displayName.split(" ")[0] || "Student"}` : "Explore your study options"} showGlobalSearch signedInUser={resolvedUser}>
    {!online ? <ResultsOfflineNotice /> : null}
    <header className="courses-page-heading"><h1>Explore Courses</h1><p>Browse degree programmes, diplomas, short courses and certifications that match your goals.</p></header>
    <CourseSearchPanel mobileOpen={mobileFiltersOpen} onChange={(patch) => updateParams(patch)} onClear={clearFilters} onMobileOpenChange={setMobileFiltersOpen} onQueryInput={setQueryInput} onSearch={submitSearch} params={params} queryInput={queryInput} suggestions={suggestionsQuery.data ?? []} suggestionsLoading={suggestionsQuery.isFetching} />
    {statisticsQuery.isPending ? <CourseStatisticsSkeleton /> : statisticsQuery.data ? <CourseStatisticsGrid statistics={statisticsQuery.data} onApplications={() => router.push("/dashboard")} onRecommended={() => router.push("/career-matcher")} onSaved={() => router.push("/dashboard")} onTotal={clearFilters} /> : null}
    <div className="courses-workspace" ref={resultsAnchor}>
      <main className="courses-results-column">
        <CourseResultsToolbar loading={resultsQuery.isFetching && !results} onViewChange={changeView} response={results} view={params.view} />
        {resultsQuery.isError ? <CoursesErrorState onRetry={() => void resultsQuery.refetch()} /> : !results ? <CourseCardSkeleton count={params.pageSize === 12 ? 6 : 9} /> : results.total === 0 ? <CoursesEmptyState onClear={clearFilters} /> : <><CourseResults onToggle={toggleBookmark} response={results} savedIds={savedIds} savingId={bookmarkMutation.isPending ? bookmarkMutation.variables.course.id : ""} view={params.view} /><CoursePagination onPage={(page) => updateParams({ page }, true)} onPageSize={(pageSize) => updateParams({ pageSize, page: 1 }, true)} page={results.page} pageSize={results.pageSize} totalPages={results.totalPages} /></>}
      </main>
      {fieldsQuery.isPending || institutionsQuery.isPending ? <CourseSideCardsSkeleton /> : <aside className="course-side-column" aria-label="Course recommendations"><RecommendedFieldsCard fields={fieldsQuery.data ?? []} onSelect={(field) => updateParams({ field, page: 1 }, true)} /><TopCourseInstitutionsCard institutions={institutionsQuery.data ?? []} /><RecentlyViewedCoursesCard courses={recentQuery.data ?? []} onToggle={toggleBookmark} savedIds={savedIds} /></aside>}
    </div>
    {toast ? <div className={`courses-toast courses-toast-${toast.tone}`} role="status"><span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button></div> : null}
    {!online ? <span className="sr-only"><WifiOff />Offline mode</span> : null}
  </StudentSearchShell>;
}

export function CoursesClient({ signedInUser }: { signedInUser: { displayName: string; email: string; role: string } }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, gcTime: 10 * 60_000 } } }));
  return <QueryClientProvider client={queryClient}><CoursesExperience signedInUser={signedInUser} /></QueryClientProvider>;
}
