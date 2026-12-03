import { chatGPTSignInPath } from "../chatgpt-auth";
import { getOptionalAppUser } from "@/lib/server-auth";
import { PublicHeaderClient } from "./public/PublicHeaderClient";

export async function SiteHeader() {
  const signedInUser = await getOptionalAppUser();
  return <PublicHeaderClient signedInUser={signedInUser ? { displayName: signedInUser.displayName } : null} signInHref={chatGPTSignInPath("/dashboard")} />;
}
