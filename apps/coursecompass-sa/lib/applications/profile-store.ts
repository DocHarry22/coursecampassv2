import { getD1, getRuntimeSetting } from "@/db/runtime";
import { applicationProfileSchema, type ApplicationProfile } from "./model";

async function profileKey() {
  const encoded = getRuntimeSetting("COURSECOMPASS_PROFILE_KEY");
  if (!encoded) throw new Error("Private profile encryption is not configured.");
  const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  if (bytes.length !== 32) throw new Error("Private profile encryption is not configured.");
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function sealProfile(profile: ApplicationProfile, ownerId: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(ownerId) }, await profileKey(), new TextEncoder().encode(JSON.stringify(profile)));
  const encode = (v: Uint8Array) => btoa(String.fromCharCode(...v));
  return `v1.${encode(iv)}.${encode(new Uint8Array(encrypted))}`;
}
export async function unsealProfile(payload: string, ownerId: string): Promise<ApplicationProfile> {
  const [version, nonce, ciphertext] = payload.split(".");
  if (version !== "v1" || !nonce || !ciphertext) throw new Error("Private profile could not be read.");
  const bytes = (v: string) => Uint8Array.from(atob(v), c => c.charCodeAt(0));
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(nonce), additionalData: new TextEncoder().encode(ownerId) }, await profileKey(), bytes(ciphertext));
  return applicationProfileSchema.parse(JSON.parse(new TextDecoder().decode(raw)));
}
export async function getApplicationProfile(ownerId: string) {
  if(ownerId.startsWith("preview-"))return {profile:applicationProfileSchema.parse({
    givenNames:"Demo",surname:"Learner",dateOfBirth:"1998-04-12",ageGroup:"adult",citizenship:"South African",
    identityType:"provide_at_source",contactEmail:"demo@example.test",mobile:"+27820000000",addressLine:"Example Road",
    city:"Test City",country:"South Africa",qualificationSystem:"NSC",schoolYear:"2016",currentStage:"completed_school",
    previousStudy:"none",consentToStore:true}),consentVersion:"",completedAt:"2026-12-12",updatedAt:"2026-12-12"};
  const row = await getD1().prepare("SELECT encrypted_payload AS payload, consent_version AS consentVersion, completed_at AS completedAt, updated_at AS updatedAt FROM learner_application_profiles WHERE owner_id=?").bind(ownerId).first<{payload:string;consentVersion:string;completedAt:string|null;updatedAt:string}>();
  return row ? { profile: await unsealProfile(row.payload, ownerId), completedAt: row.completedAt, consentVersion:row.consentVersion, updatedAt: row.updatedAt } : null;
}
