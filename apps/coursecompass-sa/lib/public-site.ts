// Public metadata is independent of the incoming host and private return paths.
export const publicOrigin = (process.env.NEXT_PUBLIC_SITE_URL || "https://coursecompass-sa.thletsholo2.chatgpt.site").replace(/\/+$/, "");
