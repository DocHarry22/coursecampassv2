import {cache} from "react";
import {requestPolicy} from "./request";
import {headers} from "next/headers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getApiAccountForRead } from "@/lib/server-auth";
import { getUserEntitlements } from "./server";
import { readPreview } from "./preview";
import {asMode} from "./policy";

// Public discovery must not create accounts or serialize account history or grant sources.
export const catalogueAccess=cache(async function catalogueAccess(){
  const snapshot=await requestPolicy();
  const simulation = Boolean(await readPreview(await headers()));
  const identity = await getChatGPTUser();
  if (!identity) return { ...snapshot, ...asMode("guest"), simulation };
  try {
    const account = await getApiAccountForRead(false);
    // A first visit can have an identity but no learner row yet. Private routes
    // still check account status and perform their normal onboarding.
    if (!account) return { ...snapshot, ...asMode("free"), simulation };
    const { signedIn, plan, benefits, degraded, policy } = await getUserEntitlements(account);
    return { signedIn, plan, benefits, degraded, simulation,policy };
  } catch {
    return { ...snapshot, ...asMode("guest"), degraded: true, simulation };
  }
});
