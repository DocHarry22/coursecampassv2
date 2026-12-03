"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";

export interface DirectoryItem {
  href: string;
  title: string;
  kicker: string;
  description: string;
  tags: string[];
  primaryFilter: string;
  secondaryFilter: string;
  dataLabel?: string;
}

interface DirectoryExplorerProps {
  items: DirectoryItem[];
  searchLabel: string;
  searchPlaceholder: string;
  primaryLabel: string;
  secondaryLabel: string;
  emptyMessage: string;
}

function labelFromValue(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function DirectoryExplorer({
  items,
  searchLabel,
  searchPlaceholder,
  primaryLabel,
  secondaryLabel,
  emptyMessage,
}: DirectoryExplorerProps) {
  const [query, setQuery] = useState("");
  const [primary, setPrimary] = useState("all");
  const [secondary, setSecondary] = useState("all");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const primaryOptions = useMemo(
    () => Array.from(new Set(items.map((item) => item.primaryFilter))).sort(),
    [items],
  );
  const secondaryOptions = useMemo(
    () => Array.from(new Set(items.map((item) => item.secondaryFilter))).sort(),
    [items],
  );

  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        const searchable = [item.title, item.kicker, item.description, ...item.tags]
          .join(" ")
          .toLowerCase();
        return (
          (!deferredQuery || searchable.includes(deferredQuery)) &&
          (primary === "all" || item.primaryFilter === primary) &&
          (secondary === "all" || item.secondaryFilter === secondary)
        );
      }),
    [deferredQuery, items, primary, secondary],
  );

  return (
    <>
      <div className="filter-bar" role="search">
        <div className="field">
          <label htmlFor="directory-search">{searchLabel}</label>
          <input
            className="search-input"
            id="directory-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            type="search"
            value={query}
          />
        </div>
        <div className="field">
          <label htmlFor="primary-filter">{primaryLabel}</label>
          <select id="primary-filter" onChange={(event) => setPrimary(event.target.value)} value={primary}>
            <option value="all">All</option>
            {primaryOptions.map((option) => (
              <option key={option} value={option}>{labelFromValue(option)}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="secondary-filter">{secondaryLabel}</label>
          <select id="secondary-filter" onChange={(event) => setSecondary(event.target.value)} value={secondary}>
            <option value="all">All</option>
            {secondaryOptions.map((option) => (
              <option key={option} value={option}>{labelFromValue(option)}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="helper-text" aria-live="polite">
        Showing {filteredItems.length} of {items.length} entries.
      </p>

      {filteredItems.length > 0 ? (
        <div className="directory-grid" style={{ marginTop: "1rem" }}>
          {filteredItems.map((item) => (
            <Link className="directory-card" href={item.href} key={item.href}>
              <span className="card-kicker">{item.kicker}</span>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              {item.dataLabel ? <span className="data-chip">{item.dataLabel}</span> : null}
              <div className="card-meta">
                {item.tags.slice(0, 3).map((tag) => (
                  <span className="meta-pill" key={tag}>{labelFromValue(tag)}</span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="resource-card" style={{ minHeight: "auto", marginTop: "1rem" }}>
          <h2>No matches yet</h2>
          <p>{emptyMessage}</p>
          <button
            className="button button-outline"
            onClick={() => { setQuery(""); setPrimary("all"); setSecondary("all"); }}
            type="button"
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
