import {validateRules} from "./registry";
import { getD1 } from "@/db/runtime";
import { digest } from "../applications/assisted/crypto";
import { modes, type Mode } from "./policy";
import { hasAdminPermission, isAdminRole } from "../admin-permissions";

export const previewCookie = "__Host-cc-preview";
export function previewKey(headers: Pick<Headers,"get">) {
  return headers.get("cookie")?.split(/;\s*/).find(s=>s.startsWith(previewCookie+"="))?.slice(previewCookie.length+1);
}
export async function readPreview(headers: Pick<Headers,"get">) {
  const raw=previewKey(headers);
  if (!raw) return null;
  const email=headers.get("oai-authenticated-user-email")?.toLowerCase();
  if (!email || !/^[a-f0-9]{64}$/.test(raw)) return "expired" as const;
  try {
    const hash=await digest(raw);
    const row=await getD1().prepare(`SELECT p.mode,a.role,r.policy,r.sequence FROM plan_previews p
      LEFT JOIN plan_preview_pins pin ON pin.digest=p.digest LEFT JOIN plan_revisions r ON r.sequence=pin.revision
      JOIN user_accounts u ON u.id=p.owner_id JOIN admin_permissions a ON a.user_email=u.email
      WHERE p.digest=? AND u.email=? AND u.status='active' AND p.expires_at>?`)
      .bind(hash,email,new Date().toISOString()).first<{mode:Mode;role:string;policy:string|null;sequence:number}>();
    if (row && isAdminRole(row.role) && hasAdminPermission(row.role,"plans.preview") && modes.includes(row.mode))
      return {mode:row.mode, policy:row.policy?validateRules(JSON.parse(row.policy),"draft."+row.sequence):undefined, id:"preview-"+hash.slice(0,32)};
  } catch { console.warn("plan preview unavailable"); }
  return "expired" as const;
}
