"use client";

import Link from "next/link";
import { Bookmark, ChevronRight, Clock3, History, Landmark, Plus, Trash2, TrendingUp, X } from "lucide-react";
import type { Institution, Opportunity, RecentSearch, SavedSearch } from "@/lib/search/search-types";
import { BookmarkButton } from "./SearchResults";

function relativeTime(value: string): string {
  const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

export function RecentSearches({ items, onSearch, onClear }: { items: RecentSearch[]; onSearch: (query: string) => void; onClear: () => void }) {
  return <section className="search-side-card cc-card"><header><h2>Recent Searches</h2><button onClick={onClear} type="button">Clear All</button></header>{items.length ? <div className="recent-search-list">{items.map((item) => <button key={item.query} onClick={() => onSearch(item.query)} type="button"><History size={15} /><span>{item.query}</span><small>{relativeTime(item.searchedAt)}</small></button>)}</div> : <div className="search-side-empty"><History size={22} /><p>Your recent searches will appear here.</p></div>}</section>;
}

export function TrendingSearches({ items, onSearch, onViewAll }: { items: Array<{ query: string; increase: number }>; onSearch: (query: string) => void; onViewAll: () => void }) {
  return <section className="search-side-card cc-card"><header><h2>Trending Searches</h2></header><div className="trending-search-list">{items.map((item) => <button key={item.query} onClick={() => onSearch(item.query)} type="button"><TrendingUp size={15} /><span>{item.query}</span><small>↑ {item.increase}%</small></button>)}</div><button className="search-side-footer" onClick={onViewAll} type="button">View All Trends</button></section>;
}

export function SavedSearchesCard({ items, onCreate, onOpen, onRemove }: { items: SavedSearch[]; onCreate: () => void; onOpen: (item: SavedSearch) => void; onRemove: (id: string) => void }) {
  return <section className="search-side-card cc-card"><header><h2>Saved Searches</h2><button onClick={onCreate} type="button"><Plus size={13} /> New</button></header>{items.length ? <div className="saved-search-list">{items.slice(0, 5).map((item) => <div key={item.id}><button onClick={() => onOpen(item)} type="button"><Bookmark size={15} /><span><strong>{item.name}</strong><small>{item.query || "All courses"}</small></span></button><button aria-label={`Remove ${item.name}`} onClick={() => onRemove(item.id)} title="Remove saved search" type="button"><Trash2 size={14} /></button></div>)}</div> : <div className="search-side-empty"><Bookmark size={22} /><p>Save a useful course search to revisit it on this device.</p><button onClick={onCreate} type="button">Save current search</button></div>}</section>;
}

export function TopInstitutionsCard({ institutions, bookmarks, onBookmark }: { institutions: Institution[]; bookmarks: Set<string>; onBookmark: (id: string, title: string) => void }) {
  return <section className="search-side-card cc-card search-top-card"><header><h2>Top Institutions</h2><Link href="/institutions">View All</Link></header><div className="top-institution-list">{institutions.map((institution, index) => <article key={institution.id}><Link className="institution-result-main" href={`/institutions/${institution.id}`}><span className="institution-logo"><Landmark size={18} /></span><span><strong>{institution.name}</strong><small>{institution.city}, {institution.province}</small></span></Link><span className="institution-rank"><strong>#{index + 1}</strong><small>{institution.rankingLabel}</small></span><BookmarkButton active={bookmarks.has(institution.id)} label={institution.name} onClick={() => onBookmark(institution.id, institution.name)} /></article>)}</div></section>;
}

export function FeaturedBursariesCard({ opportunities, bookmarks, onBookmark }: { opportunities: Opportunity[]; bookmarks: Set<string>; onBookmark: (id: string, title: string) => void }) {
  return <section className="search-side-card cc-card search-top-card"><header><h2>Top Scholarships & Bursaries</h2><Link href="/bursaries">View All</Link></header><div className="featured-bursary-list">{opportunities.map((item) => <article className={item.isClosed ? "is-closed" : ""} key={item.id}><span className="bursary-logo"><Bookmark size={17} /></span><Link href="/bursaries"><strong>{item.title}</strong><small>{item.sponsor}</small></Link><span className="bursary-value"><strong>{item.fundingAmount}</strong><small><Clock3 size={11} />{item.isClosed ? "Closed" : new Date(`${item.deadline}T12:00:00`).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}</small></span><BookmarkButton active={bookmarks.has(item.id)} label={item.title} onClick={() => onBookmark(item.id, item.title)} /></article>)}</div><Link className="search-side-footer" href="/bursaries">View All Scholarships <ChevronRight size={14} /></Link></section>;
}

export function Toast({ message, tone, onDismiss }: { message: string; tone: "success" | "error"; onDismiss: () => void }) {
  return <div className={`search-toast is-${tone}`} role={tone === "error" ? "alert" : "status"}><span>{tone === "success" ? "✓" : "!"}</span>{message}<button aria-label="Dismiss notification" onClick={onDismiss}><X size={15} /></button></div>;
}
