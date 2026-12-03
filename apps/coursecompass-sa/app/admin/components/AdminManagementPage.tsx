"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Archive, Columns3, Download, Eye, FilePlus2, Pencil, RotateCcw, UploadCloud } from "lucide-react";
import { Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Menu, MenuItem, Pagination, TextField } from "@mui/material";
import type { AdminPermission } from "@/lib/admin-permissions";
import type { AdminActor } from "./AdminLayout";
import { adminFetch, useAdminData, useDebouncedValue } from "./admin-client";
import { ConfirmationDialog, DataTable, EmptyState, ErrorState, FilterBar, LoadingSkeleton, PermissionGate, SourceVerificationBadge, StatusBadge, type TableColumn } from "./AdminPrimitives";

interface RecordItem { id: string; title?: string; displayName?: string; email?: string; slug?: string; status: string; adminRole?: string; recordType?: string; updatedAt?: string; createdAt?: string; payload?: Record<string, unknown>; [key: string]: unknown }
interface Collection { items: RecordItem[]; pagination: { page: number; pageSize: number; total: number; pages: number }; resource?: { name: string; label: string; fields: string[]; requiredFields: string[] } }

const routeResources: Array<[RegExp, string, string, AdminPermission, AdminPermission]> = [
  [/^\/admin\/content\/(institutions|courses|qualifications|faculties|campuses|careers|resources)/, "$1", "Content records", "content.read", "content.write"],
  [/^\/admin\/opportunities\/(bursaries|scholarships|internships|learnerships|graduate-programmes|jobs)/, "$1", "Opportunities", "content.read", "content.write"],
  [/^\/admin\/deadlines/, "deadlines", "Application deadlines", "applications.read", "applications.write"],
  [/^\/admin\/applications/, "applications", "Student applications", "applications.read", "applications.write"],
  [/^\/admin\/users/, "users", "Users and administrators", "users.read", "users.write"],
  [/^\/admin\/community\/groups/, "community-groups", "Community groups", "community.read", "community.moderate"],
  [/^\/admin\/community/, "moderation-reports", "Community moderation", "community.read", "community.moderate"],
  [/^\/admin\/communications/, "announcements", "Communications", "communications.read", "communications.write"],
  [/^\/admin\/support/, "support-tickets", "Support tickets", "support.read", "support.write"],
  [/^\/admin\/system\/audit-logs/, "audit-logs", "Audit logs", "audit.read", "system.write"],
  [/^\/admin\/system\/errors/, "alerts", "System alerts and errors", "system.read", "system.write"],
  [/^\/admin\/system\/jobs/, "system-jobs", "Scheduled jobs", "system.read", "system.write"],
  [/^\/admin\/system\/(settings|integrations|feature-flags|permissions|roles|backups)/, "settings", "System settings", "system.read", "system.write"],
  [/^\/admin\/system/, "system-jobs", "System operations", "system.read", "system.write"],
  [/^\/admin\/data\/(verification|duplicates)/, "approvals", "Verification and approval", "data.verify", "content.approve"],
  [/^\/admin\/data\/(import-history)/, "imports", "Import history", "data.import", "data.import"],
  [/^\/admin\/data/, "courses", "Data management", "content.read", "content.write"],
  [/^\/admin\/analytics/, "courses", "Analytics records", "analytics.read", "system.write"],
];

export function resolveAdminManagementRoute(pathname: string) {
  for (const [pattern, resourceTemplate, title, readPermission, writePermission] of routeResources) {
    const match = pathname.match(pattern);
    if (match) return { resource: resourceTemplate.replace("$1", match[1] ?? ""), title, readPermission, writePermission };
  }
  return { resource: "courses", title: "Administration", readPermission: "content.read" as AdminPermission, writePermission: "content.write" as AdminPermission };
}

function csvEscape(value: unknown) { const text = value == null ? "" : String(value); const safe = /^[=+\-@]/.test(text) ? `'${text}` : text; return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe; }

export default function AdminManagementPage({ actor }: { actor: AdminActor }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const route = resolveAdminManagementRoute(pathname);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("updated_at");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = useState(searchParams.get("create") === "1");
  const [editing, setEditing] = useState<RecordItem | null>(null);
  const [form, setForm] = useState<Record<string, string>>({ name: "", slug: "", academicYear: String(new Date().getFullYear()), officialSourceUrl: "" });
  const [archiveRecord, setArchiveRecord] = useState<RecordItem | null>(null);
  const [columnAnchor, setColumnAnchor] = useState<HTMLElement | null>(null);
  const [visibleColumns, setVisibleColumns] = useState(["record", "status", "verification", "updated", "actions"]);
  const [message, setMessage] = useState("");
  const debouncedQuery = useDebouncedValue(query);
  const url = `/api/admin/${route.resource}?page=${page}&pageSize=20&q=${encodeURIComponent(debouncedQuery)}&status=${status}&sort=${sort}`;
  const collection = useAdminData<Collection>(url, 5_000);
  const canWrite = actor.permissions.includes(route.writePermission);

  useEffect(() => { const timer = window.setTimeout(() => setPage(1), 0); return () => window.clearTimeout(timer); }, [debouncedQuery, status, sort, route.resource]);

  const columns: TableColumn<RecordItem>[] = [
    { key: "record", label: "Record", width: "230px", render: (row: RecordItem) => <span className="cc-admin-record-cell"><strong>{row.title ?? row.displayName ?? row.email ?? row.id}</strong><small>{row.slug ?? row.email ?? row.recordType ?? row.id}</small></span> },
    { key: "status", label: "Status / role", width: "130px", render: (row: RecordItem) => <StatusBadge status={String(row.adminRole ?? row.status ?? "active")} /> },
    { key: "verification", label: "Verification", width: "125px", render: (row: RecordItem) => <SourceVerificationBadge status={String(row.payload?.verificationStatus ?? (row.status === "verified" ? "verified" : "unverified"))} /> },
    { key: "updated", label: "Updated", width: "120px", render: (row: RecordItem) => <span className="cc-admin-date-cell">{row.updatedAt || row.createdAt ? new Date(String(row.updatedAt ?? row.createdAt)).toLocaleDateString("en-ZA") : "Not recorded"}</span> },
    { key: "actions", label: "Actions", width: "180px", render: (row: RecordItem) => renderRowActions(row) },
  ].filter((column) => visibleColumns.includes(column.key));

  function openCreate() { setEditing(null); setForm({ name: "", slug: "", academicYear: String(new Date().getFullYear()), officialSourceUrl: "" }); setDialogOpen(true); }
  function openEdit(row: RecordItem) { setEditing(row); const payload = row.payload ?? {}; setForm({ name: String(payload.name ?? row.title ?? row.displayName ?? ""), slug: String(row.slug ?? ""), academicYear: String(payload.academicYear ?? new Date().getFullYear()), officialSourceUrl: String(payload.officialSourceUrl ?? payload.officialCourseUrl ?? ""), provider: String(payload.provider ?? ""), institutionId: String(payload.institutionId ?? ""), closingDate: String(payload.closingDate ?? "") }); setDialogOpen(true); }

  async function operationalAction(row: RecordItem, action: string) {
    try { await adminFetch(`/api/admin/${route.resource}/${row.id}/${action}`, { method: "POST", body: JSON.stringify({ assignedToEmail: actor.email }) }); setMessage(`${action.replaceAll("-", " ")} completed.`); collection.reload(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "That action could not be completed."); }
  }

  function renderRowActions(row: RecordItem) {
    if (route.resource === "audit-logs") return <span className="cc-admin-table-actions"><Link href={`/admin/system/audit-logs?entry=${row.id}`}><Eye size={14} /> View</Link></span>;
    if (route.resource === "alerts") return <span className="cc-admin-table-actions"><button onClick={() => void operationalAction(row, "acknowledge")} type="button">Acknowledge</button><button onClick={() => void operationalAction(row, "assign")} type="button">Assign</button><button onClick={() => void operationalAction(row, "resolve")} type="button">Resolve</button></span>;
    if (route.resource === "moderation-reports") return <span className="cc-admin-table-actions"><button onClick={() => void operationalAction(row, "assign")} type="button">Assign</button><button onClick={() => void operationalAction(row, "resolve")} type="button">Resolve</button><button onClick={() => void operationalAction(row, "dismiss")} type="button">Dismiss</button><button onClick={() => void operationalAction(row, "escalate")} type="button">Escalate</button></span>;
    if (route.resource === "approvals") return <span className="cc-admin-table-actions"><button onClick={() => void operationalAction(row, "approve")} type="button">Approve</button><button onClick={() => void operationalAction(row, "request-changes")} type="button">Changes</button><button onClick={() => void operationalAction(row, "reject")} type="button">Reject</button></span>;
    if (route.resource === "support-tickets") return <span className="cc-admin-table-actions"><button onClick={() => void operationalAction(row, "assign")} type="button">Assign</button><button onClick={() => void operationalAction(row, "resolve")} type="button">Resolve</button></span>;
    return <span className="cc-admin-table-actions"><button onClick={() => router.push(`${pathname}/${row.id}`)} type="button"><Eye size={14} /> View</button>{canWrite ? <button onClick={() => openEdit(row)} type="button"><Pencil size={14} /> Edit</button> : null}{canWrite && route.resource !== "users" ? <button onClick={() => setArchiveRecord(row)} type="button">{row.status === "archived" ? <RotateCcw size={14} /> : <Archive size={14} />}{row.status === "archived" ? "Restore" : "Archive"}</button> : null}</span>;
  }

  async function save() {
    try {
      const body = route.resource === "users" ? { adminRole: form.adminRole || "analyst", status: form.status || "active", institutionId: form.institutionId || null }
        : collection.data?.resource ? { title: form.name, slug: form.slug, payload: { ...form, name: form.name } }
        : { ...form, title: form.name, subject: form.name, message: form.message, jobName: form.name, key: form.name, value: form.value };
      await adminFetch(`/api/admin/${route.resource}${editing ? `/${editing.id}` : ""}`, { method: editing ? "PATCH" : "POST", body: JSON.stringify(body) });
      setMessage(editing ? "Record updated and returned to verification." : "Record created in the verification queue."); setDialogOpen(false); collection.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "The record could not be saved."); }
  }

  async function confirmArchive() {
    if (!archiveRecord) return;
    try {
      const action = archiveRecord.status === "archived" ? "restore" : "archive";
      await adminFetch(`/api/admin/${route.resource}/${archiveRecord.id}/${action}`, { method: "POST", body: "{}" });
      setMessage(`Record ${action}d.`); setArchiveRecord(null); collection.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : "The record could not be updated."); }
  }

  async function bulkArchive() {
    for (const id of selected) await adminFetch(`/api/admin/${route.resource}/${id}/archive`, { method: "POST", body: "{}" });
    setMessage(`${selected.length} records archived.`); setSelected([]); collection.reload();
  }

  function exportRows() {
    const headers = ["id", "title", "slug", "status", "updatedAt"];
    const text = [headers.join(","), ...(collection.data?.items ?? []).map((row) => headers.map((key) => csvEscape(row[key])).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv" })); const link = document.createElement("a"); link.href = url; link.download = `${route.resource}-export.csv`; link.click(); URL.revokeObjectURL(url);
  }

  const operationalFields: Record<string, string[]> = { applications: ["userEmail", "institutionId", "programmeId", "status", "notes"], announcements: ["name", "message", "channel", "status", "scheduledAt"], "support-tickets": ["requesterEmail", "category", "name", "description", "priority"], "moderation-reports": ["reportType", "targetType", "targetId", "reason", "severity"], "system-jobs": ["name", "jobType", "nextRunAt"], settings: ["name", "value"] };
  const formFields = route.resource === "users" ? ["adminRole", "status", "institutionId"] : collection.data?.resource ? collection.data.resource.fields.filter((field) => ["name", "shortName", "institutionType", "province", "provider", "qualificationType", "nqfLevel", "duration", "apsRequirement", "academicYear", "officialSourceUrl", "officialCourseUrl", "closingDate", "institutionId"].includes(field)).slice(0, 12) : operationalFields[route.resource] ?? ["name"];

  return <section className="cc-admin-workspace">
    <div className="cc-admin-workspace-hero"><div><span>CourseCompass operations</span><h1>{collection.data?.resource?.label ?? route.title}</h1><p>Search, review, verify, export and safely archive records with a complete audit trail.</p></div><PermissionGate permission={route.writePermission} permissions={actor.permissions}><Button onClick={openCreate} startIcon={<FilePlus2 size={16} />} variant="contained">Create record</Button></PermissionGate></div>
    {message ? <div className="cc-admin-inline-toast" role="status">{message}<button aria-label="Dismiss" onClick={() => setMessage("")} type="button">×</button></div> : null}
    <section className="cc-admin-panel cc-admin-workspace-panel">
      <FilterBar query={query} setQuery={setQuery} sort={sort} setSort={setSort} status={status} setStatus={setStatus}>
        <Button onClick={(event) => setColumnAnchor(event.currentTarget)} size="small" startIcon={<Columns3 size={14} />} variant="outlined">Columns</Button>
        <Button onClick={exportRows} size="small" startIcon={<Download size={14} />} variant="outlined">Export</Button>
        {actor.permissions.includes("data.import") ? <Button component={Link} href="/admin/data/import" size="small" startIcon={<UploadCloud size={14} />} variant="outlined">Import</Button> : null}
      </FilterBar>
      {selected.length ? <div aria-label="Bulk actions for selected records" className="cc-admin-bulk-bar" role="toolbar"><strong>{selected.length} selected</strong><Button className="cc-admin-bulk-archive" color="error" onClick={() => void bulkArchive()} size="small" startIcon={<Archive size={14} />}>Archive selected</Button><Button className="cc-admin-bulk-clear" onClick={() => setSelected([])} size="small">Clear</Button></div> : null}
      {collection.loading ? <LoadingSkeleton rows={7} /> : collection.error ? <ErrorState message={collection.error} retry={collection.reload} /> : collection.data?.items.length ? <><DataTable columns={columns} rowAction={openEdit} rows={collection.data.items} selected={selected} setSelected={setSelected} /><div className="cc-admin-pagination"><span>{collection.data.pagination.total} total records</span><Pagination count={collection.data.pagination.pages} onChange={(_, value) => setPage(value)} page={page} shape="rounded" size="small" /></div></> : <EmptyState detail="Create a record or change the current search and status filters." title={`No ${route.resource.replaceAll("-", " ")} found`} />}
    </section>

    <Menu anchorEl={columnAnchor} onClose={() => setColumnAnchor(null)} open={Boolean(columnAnchor)}>{["record", "status", "verification", "updated", "actions"].map((column) => <MenuItem key={column}><FormControlLabel control={<Checkbox checked={visibleColumns.includes(column)} onChange={() => setVisibleColumns((current) => current.includes(column) ? current.filter((item) => item !== column) : [...current, column])} />} label={column.replaceAll("_", " ")} /></MenuItem>)}</Menu>
    <Dialog fullWidth maxWidth="md" onClose={() => setDialogOpen(false)} open={dialogOpen}>
      <DialogTitle>{editing ? "Edit record" : `Create ${route.resource.replaceAll("-", " ")}`}</DialogTitle>
      <DialogContent className="cc-admin-form-grid">{formFields.map((field) => field === "adminRole" ?
        <TextField key={field} label="Administrator role" onChange={(event) => setForm((current) => ({ ...current, adminRole: event.target.value }))} select value={form.adminRole ?? "analyst"}>{["super_admin", "admin", "content_admin", "data_reviewer", "community_moderator", "support_admin", "institution_admin", "analyst"].map((role) => <MenuItem key={role} value={role}>{role.replaceAll("_", " ")}</MenuItem>)}</TextField> :
        field === "status" && route.resource === "users" ? <TextField key={field} label="Account status" onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))} select value={form.status ?? "active"}><MenuItem value="active">Active</MenuItem><MenuItem value="suspended">Suspended</MenuItem></TextField> :
        <TextField fullWidth helperText={collection.data?.resource?.requiredFields.includes(field) ? "Required" : undefined} key={field} label={field.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())} onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))} required={collection.data?.resource?.requiredFields.includes(field)} slotProps={field.toLowerCase().includes("date") ? { inputLabel: { shrink: true } } : undefined} type={field.toLowerCase().includes("date") ? "date" : field.toLowerCase().includes("fee") || field.toLowerCase().includes("aps") || field.toLowerCase().includes("nqf") ? "number" : "text"} value={form[field] ?? ""} />)}</DialogContent>
      <DialogActions><Button onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={() => void save()} variant="contained">{editing ? "Save changes" : "Create record"}</Button></DialogActions>
    </Dialog>
    <ConfirmationDialog confirmLabel={archiveRecord?.status === "archived" ? "Restore" : "Archive"} detail="This uses soft archival; the record and audit history remain available." onClose={() => setArchiveRecord(null)} onConfirm={() => void confirmArchive()} open={Boolean(archiveRecord)} title={archiveRecord?.status === "archived" ? "Restore this record?" : "Archive this record?"} />
  </section>;
}
