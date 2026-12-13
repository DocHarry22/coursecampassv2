import { env } from "cloudflare:workers";
import { z } from "zod";
import { getD1 } from "@/db/runtime";
import { ContributionError, type Publication } from "./contribution-content";
import { digest } from "./health";
import { fileConsent, height, maxPages, pageBytes, width } from "./page-format";
import type { ContributionFields } from "./contribution-fields";

export function uploadsEnabled() {
  return Boolean(env.BUCKET) && env.RESOURCE_PDF_ENABLED !== "false";
}

export const uploadDetails = z.strictObject({
  title: z.string().trim().min(5).max(120),
  summary: z.string().trim().min(20).max(400),
  subject: z.string().trim().min(2).max(80),
  level: z.string().trim().regex(/^(Grade (R|[1-9]|1[0-2])|University|TVET|Occupational)$/),
  language: z.string().trim().min(2).max(50),
  type: z.enum(["Study guide", "Practice assessment", "Workbook"]),
  attested: z.literal(true),
  consent: z.literal(fileConsent),
});

function unavailable(): never {
  throw new ContributionError(409, "COPY_UNAVAILABLE", "This page copy is unavailable. Refresh the submission before continuing.");
}

// The server builds every object itself. Never pass the original file or a
// client-compressed stream into the output, even when the client is trusted.
export async function createPageCopy(pixels: Uint8Array) {
  if (!pixels.length || pixels.length % pageBytes || pixels.length > maxPages * pageBytes) {
    throw new ContributionError(422, "INVALID_PAGES", "Choose a document with 1 to 8 complete pages.");
  }
  const { PDFDocument, PDFName } = await import("pdf-lib");
  const pdf = await PDFDocument.create({ updateMetadata: false });
  for (let start = 0; start < pixels.length; start += pageBytes) {
    const bytes = pixels.subarray(start, start + pageBytes);
    if (bytes.every((b) => b === bytes[0])) throw new ContributionError(422, "BLANK_PAGE", "Remove blank pages before sharing.");
    const image = pdf.context.flateStream(bytes, {
      Type: "XObject", Subtype: "Image", Width: width, Height: height, ColorSpace: "DeviceGray", BitsPerComponent: 4,
    });
    const page = pdf.addPage([512, 724]);
    page.node.setXObject(PDFName.of("Sheet"), pdf.context.register(image));
    page.node.addContentStream(pdf.context.register(pdf.context.flateStream("q 512 0 0 724 0 0 cm /Sheet Do Q")));
  }
  return pdf.save({ useObjectStreams: false });
}

export async function stageDocument(owner: string, info: z.infer<typeof uploadDetails>, pixels: Uint8Array<ArrayBuffer>) {
  const db = getD1();
  const bucket = env.BUCKET;
  if (!bucket || !uploadsEnabled()) return unavailable();
  const hash = await digest(pixels);
  const id = crypto.randomUUID();
  const key = "library/pages/" + crypto.randomUUID();
  const stamp = new Date().toISOString();
  const pages = pixels.length / pageBytes;
  const reserved = await db.prepare(
    `INSERT INTO library_documents(id,object_key,owner_id,content_hash,pages,state,created_at)
     SELECT ?,?,?,?,?,'pending',? WHERE
     (SELECT count(*) FROM library_documents WHERE owner_id=? AND created_at>=?) < 3
     AND (SELECT count(*) FROM resource_contributions WHERE owner_id=? AND source_key LIKE 'pages:%' AND created_at>=?) < 3
     ON CONFLICT(content_hash) DO NOTHING`,
  ).bind(id,key,owner,hash,pages,stamp,owner,new Date(Date.now()-86400000).toISOString(),owner,new Date(Date.now()-86400000).toISOString()).run();
  if (!reserved.meta.changes) {
    const retry = await db.prepare(`SELECT d.id FROM library_documents d JOIN resource_contributions c ON c.id=d.id
      WHERE d.content_hash=? AND d.owner_id=? AND d.state='ready' AND c.status IN ('submitted','in_review','published')`)
      .bind(hash,owner).first<{id:string}>();
    if (retry) return { id: retry.id, existing: true };
    throw new ContributionError(409, "DOCUMENT_LIMIT", "These pages are already on file or you reached the three submissions per day limit.");
  }

  let stored = false;
  try {
    const copy = await createPageCopy(pixels);
    const checksum = await digest(new Uint8Array(copy));
    await bucket.put(key, copy);
    stored = true;
    const fields: ContributionFields = {
      kind: "link", type: info.type, title: info.title, summary: info.summary, subject: info.subject,
      collection: "study-guides", publisher: "CourseCompass community", language: info.language, level: info.level,
    };
    const event = crypto.randomUUID();
    const [result] = await db.batch([
      db.prepare(`INSERT INTO resource_contributions (id,owner_id,kind,status,resource_id,payload_json,source_key,revision,last_event_id,
        feedback,consent_version,created_at,submitted_at,updated_at)
        SELECT id,owner_id,'link','submitted',?,?,?,1,?,'',?,?,?,? FROM library_documents
        WHERE id=? AND state='pending' AND owner_id=?`)
        .bind("community-"+id, JSON.stringify(fields), "pages:"+hash,event,fileConsent,stamp,stamp,stamp,id,owner),
      db.prepare(`INSERT INTO resource_contribution_events(id,contribution_id,actor_id,action,status,detail_json,created_at)
        SELECT ?,id,owner_id,'submit','submitted',?,? FROM resource_contributions WHERE id=? AND last_event_id=?`)
        .bind(event,JSON.stringify({evidence:"Rebuilt from "+pages+" greyscale pages. Original excluded. SHA-256 "+checksum}),stamp,id,event),
      db.prepare(`UPDATE library_documents SET state='ready',file_hash=? WHERE id=? AND state='pending'
        AND EXISTS(SELECT 1 FROM resource_contributions WHERE id=? AND last_event_id=?)`).bind(checksum,id,id,event),
    ]);
    if (!result.meta.changes) return unavailable();
    return { id, existing: false };
  } catch (error) {
    // If a commit response was lost, leave the tracked object for reconciliation.
    if (!stored && error instanceof ContributionError) {
      await db.prepare("DELETE FROM library_documents WHERE id=? AND state='pending'").bind(id).run();
    }
    throw error;
  }
}

export async function readCopy(id: string) {
  const doc = await getD1().prepare("SELECT object_key AS key,file_hash AS hash FROM library_documents WHERE id=? AND state='ready'")
    .bind(id).first<{key:string;hash:string}>();
  if (!doc || !env.BUCKET) return unavailable();
  const file = await env.BUCKET.get(doc.key);
  if (!file) return unavailable();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (await digest(bytes) !== doc.hash) return unavailable();
  return bytes;
}

export function copyPublication(id: string, fields: ContributionFields, checkedOn: string): Publication {
  return { kind: "link", resource: {
    id: "community-" + id, access: "community-pdf", publisher: "CourseCompass community", collection: "study-guides",
    title: fields.title!, summary: fields.summary!, type: fields.type as "Study guide" | "Workbook" | "Practice assessment",
    subject: fields.subject, levels: [fields.level!], languages: [fields.language!], checkedOn, communityReviewed: true,
    sourceUrl: "/resources/community-" + id + "/copy",
  }};
}

export function copyResponse(bytes: Uint8Array<ArrayBuffer>, download = false) {
  return new Response(bytes, { headers: {
    "Content-Type": "application/pdf", "Content-Length": String(bytes.length),
    "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex",
    "Content-Disposition": (download ? "attachment" : "inline") + '; filename="CourseCompass-study-copy.pdf"',
  }});
}

// Claim before deletion so even concurrent restore attempts cannot revive a missing file.
export async function cleanupCopies(now = Date.now()) {
  const db = getD1();
  if (!env.BUCKET) return 0;
  const stale = `(state='deleting' OR (state='pending' AND created_at<?)
    OR (state='ready' AND (NOT EXISTS (SELECT 1 FROM resource_contributions c WHERE c.id=library_documents.id)
    OR EXISTS (SELECT 1 FROM resource_contributions c WHERE c.id=library_documents.id
      AND (c.status='declined' OR (c.status='withdrawn' AND (c.updated_at<? OR
       EXISTS(SELECT 1 FROM resource_contribution_events e WHERE e.id=c.last_event_id AND e.action='withdraw'))))))))`;
  const times = [new Date(now-3600000).toISOString(), new Date(now-30*86400000).toISOString()];
  const rows = await db.prepare("SELECT id,object_key AS key FROM library_documents WHERE "+stale+" LIMIT 10")
    .bind(...times).all<{id:string;key:string}>();
  let count = 0;
  for (const row of rows.results) {
    const claim = await db.prepare("UPDATE library_documents SET state='deleting' WHERE id=? AND "+stale).bind(row.id,...times).run();
    if (!claim.meta.changes) continue;
    await env.BUCKET.delete(row.key);
    await db.prepare("DELETE FROM library_documents WHERE id=? AND state='deleting'").bind(row.id).run();
    count++;
  }
  return count;
}
