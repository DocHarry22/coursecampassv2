"use client";

import Link from "next/link";
import { LayoutDashboard, ShieldCheck } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";

type DashboardArea = "student" | "admin" | null;

export function DashboardSwitcher({ canAccessAdmin, compact = false }: { canAccessAdmin: boolean; compact?: boolean }) {
  const pathname = usePathname();
  const adminActive = pathname.startsWith("/admin");
  const studentActive = pathname.startsWith("/dashboard");
  const routeArea: DashboardArea = adminActive ? "admin" : studentActive ? "student" : null;
  const [pendingSelection, setPendingSelection] = useState<{ from: string; area: Exclude<DashboardArea, null> } | null>(null);
  const selectedArea = pendingSelection?.from === pathname ? pendingSelection.area : routeArea;

  return (
    <nav
      aria-label="Dashboard area"
      className={`dashboard-switcher ${compact ? "is-compact" : ""} ${canAccessAdmin ? "" : "has-single-option"}`}
      data-active={selectedArea ?? "none"}
    >
      <Link aria-current={studentActive ? "page" : undefined} className={selectedArea === "student" ? "is-active" : ""} href="/dashboard" onClick={() => setPendingSelection({ from: pathname, area: "student" })}>
        <LayoutDashboard aria-hidden="true" size={compact ? 15 : 16} /><span>{compact ? "Student" : "Student Dashboard"}</span>
      </Link>
      {canAccessAdmin ? <Link aria-current={adminActive ? "page" : undefined} className={selectedArea === "admin" ? "is-active" : ""} href="/admin" onClick={() => setPendingSelection({ from: pathname, area: "admin" })}>
        <ShieldCheck aria-hidden="true" size={compact ? 15 : 16} /><span>{compact ? "Admin" : "Admin Dashboard"}</span>
      </Link> : null}
    </nav>
  );
}
