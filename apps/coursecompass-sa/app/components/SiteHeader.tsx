import { headers } from "next/headers";
import { readPreview } from "@/lib/access/preview";
import { PreviewBanner } from "./access/Preview";
import { chatGPTSignInPath, getChatGPTUser } from "../chatgpt-auth";
import { PublicHeaderClient } from "./public/PublicHeaderClient";

export async function SiteHeader() {
  // The header only displays the authenticated name. Protected routes enforce account access.
  const user = await getChatGPTUser();
  const preview=await readPreview(await headers());
  return <>{preview&&<PreviewBanner version={preview==="expired"?undefined:preview.policy?.version} mode={preview==="expired"?preview:preview.mode}/>}<PublicHeaderClient signedInUser={user ? { displayName: user.displayName } : null} signInHref={chatGPTSignInPath("/dashboard")} /></>;
}
