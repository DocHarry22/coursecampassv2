import { redirect } from "next/navigation";
import {
  getChatGPTUser,
  requireChatGPTUser,
  type ChatGPTUser,
} from "@/app/chatgpt-auth";
import { ensureDatabaseSchema, getD1, getRuntimeSetting } from "@/db/runtime";
import type { UserRole } from "@/db/schema";
import {
  hasAdminPermission,
  isAdminRole,
  type AdminPermission,
  type AdminRole,
} from "@/lib/admin-permissions";

export interface AppUser {
  preview?: import("./access/policy").Mode;
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  adminRole: AdminRole | null;
  institutionId: string | null;
  status: "active" | "suspended";
  createdAt: string;
  lastLoginAt: string;
}

async function resolveAdminAccess(email: string, legacyRole: UserRole): Promise<{ adminRole: AdminRole | null; institutionId: string | null }> {
  const database = getD1();
  const forced = legacyRole === "admin" ? "super_admin" : legacyRole === "editor" ? "content_admin" : null;
  const existing = await database.prepare("SELECT role, institution_id AS institutionId FROM admin_permissions WHERE user_email = ? LIMIT 1").bind(email).first<{ role: string; institutionId: string | null }>();
  if (forced && !existing) {
    const now = new Date().toISOString();
    await database.prepare(
      "INSERT INTO admin_permissions (user_email, role, institution_id, granted_by_email, created_at, updated_at) VALUES (?, ?, NULL, ?, ?, ?)",
    ).bind(email, forced, email, now, now).run();
    return { adminRole: forced, institutionId: null };
  }
  return {
    adminRole: isAdminRole(existing?.role) ? existing.role : forced,
    institutionId: existing?.institutionId ?? null,
  };
}

function emailSet(value: string): Set<string> {
  return new Set(
    value
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

function configuredRole(email: string): UserRole | null {
  const normalized = email.toLowerCase();
  if (emailSet(getRuntimeSetting("COURSECOMPASS_ADMIN_EMAILS")).has(normalized)) return "admin";
  if (emailSet(getRuntimeSetting("COURSECOMPASS_EDITOR_EMAILS")).has(normalized)) return "editor";
  return null;
}

function isUserRole(value: string): value is UserRole {
  return ["learner", "parent", "counsellor", "editor", "admin"].includes(value);
}

function findAccount(email: string) {
  return getD1()
    .prepare(
      `SELECT id, email, display_name AS displayName, role, status,
        created_at AS createdAt, last_login_at AS lastLoginAt
       FROM user_accounts WHERE email = ? LIMIT 1`,
    )
    .bind(email)
    .first<Record<string, string>>();
}

async function ensureAccount(identity: ChatGPTUser): Promise<AppUser> {
  if(identity.preview) return {id:identity.preview.id,preview:identity.preview.mode,email:identity.email,
    displayName:identity.displayName,role:"learner",status:"active",adminRole:null,institutionId:null,
    createdAt:"2026-12-12",lastLoginAt:"2026-12-12"};
  await ensureDatabaseSchema();
  const database = getD1();
  const now = new Date().toISOString();
  const email = identity.email.toLowerCase();
  const existing = await findAccount(email);
  const forcedRole = configuredRole(email);

  if (!existing) {
    const account: AppUser = {
      id: crypto.randomUUID(),
      email,
      displayName: identity.displayName,
      role: forcedRole ?? "learner",
      adminRole: null,
      institutionId: null,
      status: "active",
      createdAt: now,
      lastLoginAt: now,
    };
    await database
      .prepare(
        `INSERT INTO user_accounts
          (id, email, display_name, role, status, created_at, updated_at, last_login_at)
         VALUES (?, ?, ?, ?, 'active', ?, ?, ?)`,
      )
      .bind(account.id, account.email, account.displayName, account.role, now, now, now)
      .run();
    const adminAccess = await resolveAdminAccess(email, account.role);
    account.adminRole = adminAccess.adminRole;
    account.institutionId = adminAccess.institutionId;
    return account;
  }

  const existingRole = isUserRole(existing.role) ? existing.role : "learner";
  const role = forcedRole ?? existingRole;
  await database
    .prepare(
      `UPDATE user_accounts
       SET display_name = ?, role = ?, updated_at = ?, last_login_at = ?
       WHERE email = ?`,
    )
    .bind(identity.displayName, role, now, now, email)
    .run();

  const adminAccess = await resolveAdminAccess(email, role);
  return {
    id: existing.id,
    email,
    displayName: identity.displayName,
    role,
    adminRole: adminAccess.adminRole,
    institutionId: adminAccess.institutionId,
    status: existing.status === "suspended" ? "suspended" : "active",
    createdAt: existing.createdAt,
    lastLoginAt: now,
  };
}

export async function getOptionalAppUser(): Promise<AppUser | null> {
  const identity = await getChatGPTUser();
  if (!identity) return null;
  return ensureAccount(identity);
}

export async function requireAppUser(returnTo: string): Promise<AppUser> {
  const identity = await requireChatGPTUser(returnTo);
  const user = await ensureAccount(identity);
  if (user.status === "suspended") redirect("/login?status=suspended");
  return user;
}

export async function getApiUser(): Promise<AppUser | null> {
  const user = await getOptionalAppUser();
  return user?.status === "active" ? user : null;
}

// Read paths that need the active account and its identity can skip login
// bookkeeping and administrator permission checks.
export async function getApiAccountForRead(create = true): Promise<Pick<AppUser, "id" | "email" | "displayName" | "role" | "createdAt" | "preview"> | null> {
  const identity = await getChatGPTUser();
  if (!identity) return null;
  if(identity.preview) return ensureAccount(identity);

  await ensureDatabaseSchema();
  const email = identity.email.toLowerCase();
  const account = await findAccount(email);
  if (!account) {
    if(!create) return null;
    const created = await ensureAccount(identity);
    return created.status === "active" ? created : null;
  }
  if (account.status === "suspended") return null;

  return {
    id: account.id,
    email,
    displayName: identity.displayName,
    role: configuredRole(email) ?? (isUserRole(account.role) ? account.role : "learner"),
    createdAt: account.createdAt,
  };
}

function legacyAdminRole(role: UserRole | AdminRole | string | null | undefined): AdminRole | null {
  if (role === "editor") return "content_admin";
  if (role === "admin") return "super_admin";
  return isAdminRole(role) ? role : null;
}

export function canAccessAdmin(role: UserRole | AdminRole | string): boolean {
  return hasAdminPermission(legacyAdminRole(role), "dashboard.read");
}

export function canManageContent(role: UserRole | AdminRole | string): boolean {
  return hasAdminPermission(legacyAdminRole(role), "content.write") || hasAdminPermission(legacyAdminRole(role), "data.verify");
}

export function canManageUsers(role: UserRole | AdminRole | string): boolean {
  return hasAdminPermission(legacyAdminRole(role), "users.write");
}

export function can(role: UserRole | AdminRole | string | null | undefined, permission: AdminPermission): boolean {
  // An explicit staff role named admin is not the legacy account bootstrap role.
  if (permission.startsWith("plans.")) return isAdminRole(role) && hasAdminPermission(role,permission);
  return hasAdminPermission(legacyAdminRole(role), permission);
}

export function getEffectiveAdminRole(user: Pick<AppUser, "role" | "adminRole">): AdminRole | null {
  return user.adminRole ?? legacyAdminRole(user.role);
}

interface AuditContext {
  module?: string;
  previous?: unknown;
  next?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
  reason?: string | null;
  result?: "success" | "failure";
  correlationId?: string;
}

export async function writeAuditLog(
  actorEmail: string,
  action: string,
  entityType: string,
  entityId: string,
  detail: Record<string, unknown> = {},
  context: AuditContext = {},
): Promise<void> {
  await ensureDatabaseSchema();
  await getD1()
    .prepare(
      `INSERT INTO audit_logs
        (id, actor_email, action, entity_type, entity_id, module, previous_json,
         new_json, detail_json, ip_address, user_agent, reason, result,
         correlation_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      actorEmail,
      action,
      entityType,
      entityId,
      context.module ?? entityType,
      JSON.stringify(context.previous ?? {}),
      JSON.stringify(context.next ?? {}),
      JSON.stringify(detail),
      context.ipAddress ?? null,
      context.userAgent ?? null,
      context.reason ?? null,
      context.result ?? "success",
      context.correlationId ?? crypto.randomUUID(),
      new Date().toISOString(),
    )
    .run();
}
