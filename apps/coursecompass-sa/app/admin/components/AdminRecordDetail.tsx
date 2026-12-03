"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Archive, CheckCircle2, ExternalLink, FileClock, Pencil, RotateCcw, ShieldCheck } from "lucide-react";
import { Button } from "@mui/material";
import type { AdminActor } from "./AdminLayout";
import { adminFetch, useAdminData } from "./admin-client";
import { EmptyState, ErrorState, LoadingSkeleton, SourceVerificationBadge, StatusBadge } from "./AdminPrimitives";
import { resolveAdminManagementRoute } from "./AdminManagementPage";

interface DetailRecord { id: string; title?: string; displayName?: string; email?: string; slug?: string; status: string; updatedAt?: string; createdAt?: string; payload?: Record<string, unknown>; verification?: Record<string, unknown> | null; auditHistory?: Array<Record<string, unknown>>; [key: string]: unknown }

export default function AdminRecordDetail({ actor }: { actor: AdminActor }) {
  const pathname = usePathname();
  const router = useRouter();
  const route = resolveAdminManagementRoute(pathname);
  const id = pathname.split("/").filter(Boolean).at(-1) ?? "";
  const detail = useAdminData<DetailRecord>(`/api/admin/${route.resource}/${encodeURIComponent(id)}`, 5_000);
  const writeAllowed = actor.permissions.includes(route.writePermission);

  async function action(value: string) {
    try {
      await adminFetch(`/api/admin/${route.resource}/${id}/${value}`, { method: "POST", body: JSON.stringify(value === "verify" ? { sourceUrl: detail.data?.payload?.officialSourceUrl ?? detail.data?.payload?.officialCourseUrl, academicYear: detail.data?.payload?.academicYear, publish: false } : {}) });
      detail.reload();
    } catch { detail.reload(); }
  }

  if (detail.loading) return <LoadingSkeleton rows={8} />;
  if (detail.error) return <ErrorState message={detail.error} retry={detail.reload} />;
  if (!detail.data) return <EmptyState detail="The requested record may have been archived or removed from your scope." title="Record not found" />;
  const record = detail.data;
  const title = record.title ?? record.displayName ?? record.email ?? record.id;
  const payload = record.payload ?? Object.fromEntries(Object.entries(record).filter(([key]) => !["id", "title", "displayName", "email", "status", "auditHistory"].includes(key)));

  return <section className="cc-admin-record-detail">
    <div className="cc-admin-detail-heading"><div><Link href={pathname.split("/").slice(0, -1).join("/") || "/admin"}><ArrowLeft size={15} /> Back to list</Link><span>{route.title}</span><h1>{title}</h1><div><StatusBadge status={record.status ?? "active"} /><SourceVerificationBadge status={String(record.verification?.status ?? record.payload?.verificationStatus ?? "unverified")} /></div></div><div>{writeAllowed ? <><Button onClick={() => router.push(`${pathname}?edit=1`)} startIcon={<Pencil size={15} />} variant="outlined">Edit</Button>{record.status === "archived" ? <Button onClick={() => void action("restore")} startIcon={<RotateCcw size={15} />}>Restore</Button> : <Button color="warning" onClick={() => void action("archive")} startIcon={<Archive size={15} />}>Archive</Button>}</> : null}{actor.permissions.includes("data.verify") ? <Button onClick={() => void action("verify")} startIcon={<ShieldCheck size={15} />} variant="contained">Verify source</Button> : null}</div></div>
    <div className="cc-admin-detail-grid"><section className="cc-admin-panel"><h2>Record fields</h2><dl className="cc-admin-detail-list">{Object.entries(payload).map(([key, value]) => <div key={key}><dt>{key.replace(/([A-Z])/g, " $1")}</dt><dd>{typeof value === "boolean" ? value ? "Yes" : "No" : typeof value === "object" ? JSON.stringify(value) : String(value ?? "Not provided")}{/url/i.test(key) && typeof value === "string" && /^https:\/\//.test(value) ? <a href={value} rel="noreferrer" target="_blank"><ExternalLink size={12} /> Official source</a> : null}</dd></div>)}</dl></section><section className="cc-admin-panel"><h2><CheckCircle2 size={17} /> Verification</h2>{record.verification ? <dl className="cc-admin-detail-list">{Object.entries(record.verification).filter(([key]) => !key.includes("Json")).map(([key, value]) => <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{String(value ?? "Not recorded")}</dd></div>)}</dl> : <EmptyState detail="Attach an official source, academic year and review notes before publishing." title="No verified source" />}</section></div>
    <section className="cc-admin-panel"><h2><FileClock size={17} /> Audit history</h2>{record.auditHistory?.length ? <div className="cc-admin-audit-list">{record.auditHistory.map((item, index) => <div key={String(item.id ?? index)}><span><strong>{String(item.action ?? "Record updated").replaceAll(".", " ")}</strong><small>{String(item.actorEmail ?? item.actor_email ?? "System")}</small></span><span>{String(item.module ?? route.resource)}</span><time>{item.createdAt || item.created_at ? new Date(String(item.createdAt ?? item.created_at)).toLocaleString("en-ZA") : "Not recorded"}</time></div>)}</div> : <EmptyState detail="Changes to this record will be recorded here." title="No audit entries" />}</section>
  </section>;
}

