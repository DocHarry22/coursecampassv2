"use client";

import { lazy, Suspense } from "react";
import { usePathname } from "next/navigation";
import type { AdminActor } from "./components/AdminLayout";
import { AdminLayout } from "./components/AdminLayout";
import { LoadingSkeleton } from "./components/AdminPrimitives";

const AdminOverview = lazy(() => import("./components/AdminOverview"));
const AdminManagementPage = lazy(() => import("./components/AdminManagementPage"));
const AdminImportPage = lazy(() => import("./components/AdminImportPage"));
const AdminRecordDetail = lazy(() => import("./components/AdminRecordDetail"));

function isDetailRoute(pathname: string) {
  return [
    /^\/admin\/content\/(?:institutions|courses|qualifications|faculties|campuses|careers|resources)\/[^/]+$/,
    /^\/admin\/opportunities\/(?:bursaries|scholarships|internships|learnerships|graduate-programmes|jobs)\/[^/]+$/,
    /^\/admin\/deadlines\/[^/]+$/,
    /^\/admin\/users\/[^/]+$/,
  ].some((pattern) => pattern.test(pathname));
}

export function AdminPortal({ actor }: { actor: AdminActor }) {
  const pathname = usePathname();
  let page: React.ReactNode;
  if (pathname === "/admin") page = <AdminOverview actor={actor} />;
  else if (pathname === "/admin/data/import") page = <AdminImportPage actor={actor} />;
  else if (isDetailRoute(pathname)) page = <AdminRecordDetail actor={actor} />;
  else page = <AdminManagementPage actor={actor} />;
  return <AdminLayout actor={actor}><Suspense fallback={<LoadingSkeleton rows={9} />}>{page}</Suspense></AdminLayout>;
}

