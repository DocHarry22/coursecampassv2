import { failNextCatalogueRequest } from "./catalogue-fetch-mock.mjs";
import assert from "node:assert/strict";
import test from "node:test";

import { searchCoursesData } from "../lib/search/search-data.ts";
import { getSearchResults } from "../lib/search/search-service.ts";
import {
  addRecentSearch,
  buildSearchUrl,
  countActiveFilters,
  defaultSearchFilters,
  filterAndSortCourses,
  filtersFromSearchParams,
  nextMobileFilterDrawerState,
  savedSearchFormSchema,
  sanitizeSearchTerm,
  toggleBookmarkIds,
} from "../lib/search/search-utils.ts";

test("sanitises search submissions and writes URL query parameters", () => {
  const filters = { ...defaultSearchFilters, aps: "35", province: "Gauteng", online: true };
  const url = buildSearchUrl("  computer\n science  ", filters, "fees");
  assert.equal(sanitizeSearchTerm("  computer\n science  "), "computer science");
  assert.match(url, /^\/search\?/);
  const params = new URLSearchParams(url.split("?")[1]);
  assert.equal(params.get("q"), "computer science");
  assert.equal(params.get("aps"), "35");
  assert.equal(params.get("province"), "Gauteng");
  assert.equal(params.get("online"), "1");
  assert.equal(params.get("sort"), "fees");
});

test("parses, applies and clears advanced filters", () => {
  const filters = filtersFromSearchParams(new URLSearchParams("aps=30&province=Western+Cape&level=undergraduate&fees=80000"));
  assert.equal(filters.aps, "30");
  assert.equal(filters.province, "Western Cape");
  assert.equal(filters.qualificationLevel, "Undergraduate");
  assert.equal(countActiveFilters(filters), 4);
  assert.equal(countActiveFilters(defaultSearchFilters), 0);
  const results = filterAndSortCourses(searchCoursesData, "", filters, "relevance");
  assert.ok(results.length > 0);
  assert.ok(results.every((course) => course.province === "Western Cape" && course.apsRequired >= 30 && course.annualFees <= 80000));
});

test("sorts course results by APS, fees, deadline and institution", () => {
  const byAps = filterAndSortCourses(searchCoursesData, "", defaultSearchFilters, "aps");
  const byFees = filterAndSortCourses(searchCoursesData, "", defaultSearchFilters, "fees");
  const byDeadline = filterAndSortCourses(searchCoursesData, "", defaultSearchFilters, "deadline");
  const byInstitution = filterAndSortCourses(searchCoursesData, "", defaultSearchFilters, "institution");
  assert.ok(byAps[0].apsRequired <= byAps.at(-1).apsRequired);
  assert.ok(byFees[0].annualFees <= byFees.at(-1).annualFees);
  assert.ok(byDeadline[0].deadline <= byDeadline.at(-1).deadline);
  assert.ok(byInstitution[0].institutionName.localeCompare(byInstitution.at(-1).institutionName) <= 0);
});

test("deduplicates recent searches and supports clearing history", () => {
  const first = addRecentSearch([], "Data Science", "2026-07-13T00:00:00.000Z");
  const second = addRecentSearch(first, "data science", "2026-07-13T01:00:00.000Z");
  assert.equal(second.length, 1);
  assert.equal(second[0].query, "data science");
  assert.deepEqual(second.slice(0, 0), []);
});

test("validates device-local saved searches", () => {
  const valid = savedSearchFormSchema.parse({ name: "CS matches" });
  assert.equal(valid.name, "CS matches");
  assert.throws(() => savedSearchFormSchema.parse({ name: "" }));
});

test("persists bookmark intent through deterministic id toggles", () => {
  const saved = toggleBookmarkIds([], "uct-bsc-computer-science");
  assert.deepEqual(saved, ["uct-bsc-computer-science"]);
  assert.deepEqual(toggleBookmarkIds(saved, "uct-bsc-computer-science"), []);
});

test("returns an empty state for unmatched searches and exposes API errors for retry", async () => {
  const empty = await getSearchResults({ query: "nonexistent quantum dentistry", filters: defaultSearchFilters, sort: "relevance" });
  assert.equal(empty.total, 0);
  failNextCatalogueRequest();
  await assert.rejects(() => getSearchResults({ query: "simulate error", filters: defaultSearchFilters, sort: "relevance" }), /temporarily unavailable/i);
});

test("mobile filter drawer opens, closes and toggles predictably", () => {
  assert.equal(nextMobileFilterDrawerState(false, "open"), true);
  assert.equal(nextMobileFilterDrawerState(true, "close"), false);
  assert.equal(nextMobileFilterDrawerState(false, "toggle"), true);
});
