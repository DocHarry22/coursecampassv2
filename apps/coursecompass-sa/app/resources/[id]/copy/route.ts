import { getPublishedResource } from "@/lib/resources/published";
import { copyResponse, readCopy } from "@/lib/resources/documents";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const missing = () => new Response("This copy is unavailable.", {status:404,headers:{"Cache-Control":"no-store"}});
  if (!/^community-[a-f0-9-]{36}$/.test(id)) return missing();
  const entry = await getPublishedResource(id);
  if (entry?.access !== "community-pdf" || entry.sourceUrl !== "/resources/"+id+"/copy") return missing();
  try {
    const bytes = await readCopy(id.slice("community-".length));
    return copyResponse(bytes, new URL(request.url).searchParams.get("download") === "1");
  } catch { return missing(); }
}
