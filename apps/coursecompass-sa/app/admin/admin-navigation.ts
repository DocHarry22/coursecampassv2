import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle, Archive, BarChart3, Bell, BookOpen, BriefcaseBusiness, Building2,
  CalendarDays, CheckSquare, ClipboardList, CloudCog, Database, FileCheck2,
  FileDown, FilePenLine, FileText, Flag, GraduationCap, Headphones, Inbox,
  Layers3, LayoutDashboard, Mail, MapPin, MessageSquare, Network, PanelsTopLeft,
  RefreshCcw, ScrollText, SearchCheck, Settings, Shield, ShieldCheck, Tags,
  UploadCloud, UserCog, UserRoundCheck, Users, UsersRound,
  Workflow, Wrench,
} from "lucide-react";
import type { AdminPermission } from "@/lib/admin-permissions";

export interface AdminNavItem { label: string; href: string; icon: LucideIcon; permission: AdminPermission }
export interface AdminNavGroup { label: string; items: AdminNavItem[] }

export const adminNavigation: AdminNavGroup[] = [
  { label: "", items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard, permission: "dashboard.read" }] },
  { label: "Plans & feature access", items: [
    {label:"Plans & features",href:"/admin/plans",icon:ShieldCheck,permission:"plans.view"},
  ] },
  { label: "Content", items: [
    { label: "Institutions", href: "/admin/content/institutions", icon: Building2, permission: "content.read" },
    { label: "Courses", href: "/admin/content/courses", icon: BookOpen, permission: "content.read" },
    { label: "Qualifications", href: "/admin/content/qualifications", icon: GraduationCap, permission: "content.read" },
    { label: "Faculties", href: "/admin/content/faculties", icon: Layers3, permission: "content.read" },
    { label: "Campuses", href: "/admin/content/campuses", icon: MapPin, permission: "content.read" },
    { label: "Careers", href: "/admin/content/careers", icon: BriefcaseBusiness, permission: "content.read" },
    { label: "Resources", href: "/admin/content/resources", icon: FileText, permission: "content.read" },
    { label: "Library operations", href: "/admin/resource-library", icon: BookOpen, permission: "content.approve" },
    { label: "Resource submissions", href: "/admin/resource-contributions", icon: ClipboardList, permission: "content.approve" },
  ] },
  { label: "Opportunities", items: [
    { label: "Funding source review", href: "/admin/funding", icon: SearchCheck, permission: "content.read" },
    { label: "Bursaries", href: "/admin/opportunities/bursaries", icon: GraduationCap, permission: "content.read" },
    { label: "Scholarships", href: "/admin/opportunities/scholarships", icon: Tags, permission: "content.read" },
    { label: "Internships", href: "/admin/opportunities/internships", icon: BriefcaseBusiness, permission: "content.read" },
    { label: "Learnerships", href: "/admin/opportunities/learnerships", icon: Workflow, permission: "content.read" },
    { label: "Graduate programmes", href: "/admin/opportunities/graduate-programmes", icon: UserRoundCheck, permission: "content.read" },
    { label: "Jobs", href: "/admin/opportunities/jobs", icon: Inbox, permission: "content.read" },
    { label: "Deadlines", href: "/admin/deadlines", icon: CalendarDays, permission: "applications.read" },
  ] },
  { label: "Applications", items: [
    { label: "Student applications", href: "/admin/applications", icon: ClipboardList, permission: "applications.read" },
    { label: "Application statuses", href: "/admin/applications/statuses", icon: CheckSquare, permission: "applications.read" },
    { label: "Supporting documents", href: "/admin/applications/documents", icon: FileCheck2, permission: "applications.read" },
    { label: "Application workflows", href: "/admin/applications/workflows", icon: Workflow, permission: "applications.write" },
  ] },
  { label: "Data management", items: [
    { label: "CSV import", href: "/admin/data/import", icon: UploadCloud, permission: "data.import" },
    { label: "Bulk editor", href: "/admin/data", icon: FilePenLine, permission: "content.write" },
    { label: "Verification queue", href: "/admin/data/verification", icon: SearchCheck, permission: "data.verify" },
    { label: "Duplicate detection", href: "/admin/data/duplicates", icon: RefreshCcw, permission: "data.verify" },
    { label: "Import history", href: "/admin/data/import-history", icon: ScrollText, permission: "data.import" },
    { label: "Exports", href: "/admin/data/exports", icon: FileDown, permission: "data.export" },
    { label: "Archived records", href: "/admin/data/archived", icon: Archive, permission: "content.read" },
  ] },
  { label: "Community", items: [
    { label: "Posts", href: "/admin/community/posts", icon: PanelsTopLeft, permission: "community.read" },
    { label: "Comments", href: "/admin/community/comments", icon: MessageSquare, permission: "community.read" },
    { label: "Groups", href: "/admin/community/groups", icon: UsersRound, permission: "community.read" },
    { label: "Reports", href: "/admin/community/reports", icon: Flag, permission: "community.read" },
    { label: "Moderation queue", href: "/admin/community", icon: ShieldCheck, permission: "community.moderate" },
    { label: "Banned users", href: "/admin/community/banned-users", icon: Shield, permission: "community.moderate" },
    { label: "Verified mentors", href: "/admin/community/mentors", icon: UserRoundCheck, permission: "community.read" },
  ] },
  { label: "Users", items: [
    { label: "Students", href: "/admin/users?type=student", icon: Users, permission: "users.read" },
    { label: "Mentors", href: "/admin/users?type=mentor", icon: UserRoundCheck, permission: "users.read" },
    { label: "Institution representatives", href: "/admin/users?type=institution", icon: Building2, permission: "users.read" },
    { label: "Administrators", href: "/admin/users?type=admin", icon: UserCog, permission: "users.read" },
    { label: "Roles & permissions", href: "/admin/system/roles", icon: ShieldCheck, permission: "roles.write" },
  ] },
  { label: "Communications", items: [
    { label: "Announcements", href: "/admin/communications/announcements", icon: Bell, permission: "communications.read" },
    { label: "Emails", href: "/admin/communications/emails", icon: Mail, permission: "communications.read" },
    { label: "Push notifications", href: "/admin/communications/push", icon: Bell, permission: "communications.read" },
    { label: "Templates", href: "/admin/communications/templates", icon: FileText, permission: "communications.read" },
    { label: "Audience segments", href: "/admin/communications/segments", icon: UsersRound, permission: "communications.read" },
    { label: "Delivery reports", href: "/admin/communications/delivery", icon: BarChart3, permission: "communications.read" },
  ] },
  { label: "Analytics", items: [
    { label: "Platform overview", href: "/admin/analytics", icon: BarChart3, permission: "analytics.read" },
    { label: "Search analytics", href: "/admin/analytics/search", icon: SearchCheck, permission: "analytics.read" },
    { label: "Course analytics", href: "/admin/analytics/courses", icon: BookOpen, permission: "analytics.read" },
    { label: "Institution analytics", href: "/admin/analytics/institutions", icon: Building2, permission: "analytics.read" },
    { label: "Opportunity analytics", href: "/admin/analytics/opportunities", icon: BriefcaseBusiness, permission: "analytics.read" },
    { label: "Community analytics", href: "/admin/analytics/community", icon: UsersRound, permission: "analytics.read" },
  ] },
  { label: "Support", items: [
    { label: "Tickets", href: "/admin/support", icon: Headphones, permission: "support.read" },
    { label: "Feedback", href: "/admin/support/feedback", icon: MessageSquare, permission: "support.read" },
    { label: "Data corrections", href: "/admin/support/data-corrections", icon: Wrench, permission: "support.read" },
    { label: "Contact enquiries", href: "/admin/support/contact", icon: Mail, permission: "support.read" },
  ] },
  { label: "System", items: [
    { label: "General settings", href: "/admin/system/settings", icon: Settings, permission: "system.read" },
    { label: "Roles", href: "/admin/system/roles", icon: UserCog, permission: "roles.write" },
    { label: "Permissions", href: "/admin/system/permissions", icon: ShieldCheck, permission: "roles.write" },
    { label: "Integrations", href: "/admin/system/integrations", icon: Network, permission: "system.read" },
    { label: "Feature flags", href: "/admin/system/feature-flags", icon: Flag, permission: "system.write" },
    { label: "Scheduled jobs", href: "/admin/system/jobs", icon: CloudCog, permission: "system.read" },
    { label: "Error logs", href: "/admin/system/errors", icon: AlertTriangle, permission: "system.read" },
    { label: "Audit logs", href: "/admin/system/audit-logs", icon: ScrollText, permission: "audit.read" },
    { label: "Backups", href: "/admin/system/backups", icon: Database, permission: "system.read" },
  ] },
];

export function navItemForPath(pathname: string) {
  return adminNavigation.flatMap((group) => group.items).filter((item) => pathname === item.href.split("?")[0] || pathname.startsWith(`${item.href.split("?")[0]}/`)).sort((a, b) => b.href.length - a.href.length)[0];
}
