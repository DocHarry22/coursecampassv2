import { redirect } from "next/navigation";
import { adminRoleLabels, permissionsForRole } from "@/lib/admin-permissions";
import { canAccessAdmin, getEffectiveAdminRole, requireAppUser } from "@/lib/server-auth";
import { AdminPortal } from "./AdminPortal";

export async function AdminPageShell({ returnTo }: { returnTo: string }) {
  const user = await requireAppUser(returnTo);
  const role = getEffectiveAdminRole(user);
  if (!role || !canAccessAdmin(role)) redirect("/dashboard?admin=forbidden");
  return <AdminPortal actor={{ displayName: user.displayName, email: user.email, role, roleLabel: adminRoleLabels[role], institutionId: user.institutionId, permissions: [...permissionsForRole(role)] }} />;
}
