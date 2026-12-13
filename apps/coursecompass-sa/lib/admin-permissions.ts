export const adminRoleValues = [
  "super_admin",
  "admin",
  "content_admin",
  "data_reviewer",
  "community_moderator",
  "support_admin",
  "institution_admin",
  "analyst",
] as const;

export type AdminRole = (typeof adminRoleValues)[number];

export const adminPermissionValues = [
  "plans.view", "plans.preview", "plans.edit", "plans.publish", "plans.restore",
  "dashboard.read",
  "content.read",
  "content.write",
  "content.approve",
  "content.publish",
  "data.import",
  "data.export",
  "data.verify",
  "applications.read",
  "applications.write",
  "community.read",
  "community.moderate",
  "users.read",
  "users.write",
  "roles.write",
  "communications.read",
  "communications.write",
  "analytics.read",
  "support.read",
  "support.write",
  "system.read",
  "system.write",
  "audit.read",
] as const;

export type AdminPermission = (typeof adminPermissionValues)[number];

const allPermissions = [...adminPermissionValues];

export const adminRolePermissions: Record<AdminRole, readonly AdminPermission[]> = {
  super_admin: allPermissions,
  admin: allPermissions.filter((permission) => permission !== "plans.publish" && permission !== "plans.restore" && permission !== "system.write" && permission !== "roles.write"),
  content_admin: [
    "dashboard.read", "content.read", "content.write", "content.approve", "content.publish",
    "data.import", "data.export", "applications.read", "applications.write", "analytics.read", "audit.read",
  ],
  data_reviewer: [
    "dashboard.read", "content.read", "content.approve", "data.verify", "data.export",
    "applications.read", "analytics.read", "audit.read",
  ],
  community_moderator: [
    "dashboard.read", "community.read", "community.moderate", "users.read",
    "communications.read", "support.read", "audit.read",
  ],
  support_admin: [
    "plans.view", "plans.preview",
    "dashboard.read", "users.read", "applications.read", "communications.read",
    "communications.write", "support.read", "support.write", "audit.read",
  ],
  institution_admin: [
    "dashboard.read", "content.read", "content.write", "applications.read",
    "applications.write", "analytics.read", "data.export", "audit.read",
  ],
  analyst: ["plans.view", "dashboard.read", "content.read", "data.export", "analytics.read", "system.read", "audit.read"],
};

export const adminRoleLabels: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  content_admin: "Content Admin",
  data_reviewer: "Data Reviewer",
  community_moderator: "Community Moderator",
  support_admin: "Support Admin",
  institution_admin: "Institution Admin",
  analyst: "Analyst",
};

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === "string" && adminRoleValues.includes(value as AdminRole);
}

export function permissionsForRole(role: AdminRole | null | undefined): readonly AdminPermission[] {
  return role ? adminRolePermissions[role] : [];
}

export function hasAdminPermission(role: AdminRole | null | undefined, permission: AdminPermission): boolean {
  return permissionsForRole(role).includes(permission);
}

export function normaliseAdminRole(value: string): AdminRole | null {
  const normalized = value.trim().toLowerCase().replaceAll(" ", "_");
  const aliases: Record<string, AdminRole> = {
    reviewer: "data_reviewer",
    moderator: "community_moderator",
    content_reviewer: "data_reviewer",
  };
  const candidate = aliases[normalized] ?? normalized;
  return isAdminRole(candidate) ? candidate : null;
}

