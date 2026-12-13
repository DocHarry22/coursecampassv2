import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getPublishedResource } from "@/lib/resources/published";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const resource = await getPublishedResource((await params).id);
  if (!resource?.checklist) return new Response("Resource download not found", { status: 404 });

  const pdf = await PDFDocument.create();
  pdf.setTitle(resource.title);
  pdf.setAuthor("CourseCompass SA");
  pdf.setLanguage("en-ZA");
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const width = 595.28;
  const height = 841.89;
  const margin = 48;
  const navy = rgb(0.03, 0.11, 0.25);
  const blue = rgb(0.04, 0.30, 0.70);
  let page = pdf.addPage([width, height]);
  let top = height - margin;

  function paragraph(value: string, size: number, x: number, emphasised = false) {
    const font = emphasised ? bold : regular;
    const lines: string[] = [];
    let line = "";
    for (const word of value.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && font.widthOfTextAtSize(candidate, size) > width - margin - x) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
    for (const text of lines) {
      if (top < margin + size) {
        page = pdf.addPage([width, height]);
        top = height - margin;
      }
      page.drawText(text, { x, y: top - size, font, size, color: emphasised ? blue : navy });
      top -= size * 1.45;
    }
    top -= 10;
  }

  paragraph("CourseCompass SA", 12, margin, true);
  paragraph(resource.title, 24, margin, true);
  paragraph(resource.summary, 12, margin);
  resource.checklist.forEach((item, index) => paragraph(`${index + 1}. ${item}`, 12, margin));
  paragraph("Check the institution or funder’s current document requirements before applying.", 10, margin);

  const bytes = new Uint8Array(await pdf.save());
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${resource.id}.pdf"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
