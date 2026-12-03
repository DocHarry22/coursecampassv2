"use client";

import { AlertCircle, CheckCircle2, Inbox, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton } from "@mui/material";
import type { AdminPermission } from "@/lib/admin-permissions";

export function StatusBadge({ status }: { status: string }) {
  const tone = /critical|failed|rejected|suspended|overdue/i.test(status) ? "red" : /high|pending|review|waiting|outdated/i.test(status) ? "orange" : /verified|healthy|approved|published|completed|active|sent|resolved/i.test(status) ? "green" : /draft|scheduled|medium/i.test(status) ? "purple" : "blue";
  return <span className={`cc-admin-status cc-admin-tone-${tone}`}><i aria-hidden="true" />{status.replaceAll("_", " ")}</span>;
}

export function SourceVerificationBadge({ status = "unverified" }: { status?: string }) {
  return <span className={`cc-admin-source-badge ${status === "verified" ? "is-verified" : ""}`}><ShieldCheck size={13} />{status.replaceAll("_", " ")}</span>;
}

export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return <div aria-label="Loading administrator data" className="cc-admin-loading-stack" role="status">{Array.from({ length: rows }, (_, index) => <Skeleton height={58} key={index} sx={{ borderRadius: 2, transform: "none" }} variant="rounded" />)}</div>;
}

export function EmptyState({ title = "No records yet", detail = "Create the first record or adjust your filters." }: { title?: string; detail?: string }) {
  return <div className="cc-admin-empty"><Inbox size={28} /><strong>{title}</strong><span>{detail}</span></div>;
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return <div className="cc-admin-error" role="alert"><AlertCircle size={22} /><span><strong>Something needs attention</strong><small>{message}</small></span><Button onClick={retry} size="small" startIcon={<RefreshCw size={14} />}>Retry</Button></div>;
}

export function PermissionGate({ permission, permissions, children, fallback = null }: { permission: AdminPermission; permissions: readonly AdminPermission[]; children: React.ReactNode; fallback?: React.ReactNode }) {
  return permissions.includes(permission) ? children : fallback;
}

export interface TableColumn<T> { key: string; label: string; render: (row: T) => React.ReactNode; width?: string }

export function DataTable<T extends { id: string }>({ columns, rows, selected, setSelected, rowAction }: { columns: TableColumn<T>[]; rows: T[]; selected: string[]; setSelected: (ids: string[]) => void; rowAction?: (row: T) => void }) {
  const allSelected = rows.length > 0 && rows.every((row) => selected.includes(row.id));
  return <div className="cc-admin-data-table" role="table" aria-rowcount={rows.length}>
    <div className="cc-admin-data-head cc-admin-flex-table" role="row"><span><Checkbox checked={allSelected} onChange={() => setSelected(allSelected ? [] : rows.map((row) => row.id))} size="small" /></span>{columns.map((column) => <span key={column.key} role="columnheader" style={{ minWidth: column.width }}>{column.label}</span>)}</div>
    {rows.map((row) => <div className="cc-admin-data-row cc-admin-flex-table" key={row.id} onDoubleClick={() => rowAction?.(row)} role="row"><span><Checkbox checked={selected.includes(row.id)} onChange={() => setSelected(selected.includes(row.id) ? selected.filter((id) => id !== row.id) : [...selected, row.id])} size="small" /></span>{columns.map((column) => <span key={column.key} role="cell">{column.render(row)}</span>)}</div>)}
  </div>;
}

export function FilterBar({ query, setQuery, status, setStatus, sort, setSort, children }: { query: string; setQuery: (value: string) => void; status: string; setStatus: (value: string) => void; sort: string; setSort: (value: string) => void; children?: React.ReactNode }) {
  return <div className="cc-admin-filter-bar"><label><Search size={16} /><input aria-label="Search records" onChange={(event) => setQuery(event.target.value)} placeholder="Search records…" value={query} /></label><select aria-label="Filter by status" onChange={(event) => setStatus(event.target.value)} value={status}><option value="all">All statuses</option><option value="verified">Verified</option><option value="pending_verification">Pending review</option><option value="draft">Draft</option><option value="archived">Archived</option></select><select aria-label="Sort records" onChange={(event) => setSort(event.target.value)} value={sort}><option value="updated_at">Recently updated</option><option value="created_at">Recently created</option><option value="title">Title</option><option value="status">Status</option></select>{children}</div>;
}

export function ConfirmationDialog({ open, title, detail, confirmLabel, onClose, onConfirm }: { open: boolean; title: string; detail: string; confirmLabel: string; onClose: () => void; onConfirm: () => void }) {
  return <Dialog open={open} onClose={onClose}><DialogTitle>{title}</DialogTitle><DialogContent><p>{detail}</p></DialogContent><DialogActions><Button onClick={onClose}>Cancel</Button><Button color="error" onClick={onConfirm} startIcon={<CheckCircle2 size={15} />} variant="contained">{confirmLabel}</Button></DialogActions></Dialog>;
}

