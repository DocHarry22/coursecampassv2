import { width, height, maxInput, maxPages, pageBytes } from "@/lib/resources/page-format";

// Render locally and discard the source structure, annotations and metadata.
export async function preparePages(file: File, progress: (message: string) => void) {
  if (!file.name.toLowerCase().endsWith(".pdf") || !file.size || file.size > maxInput) throw new Error("Select a PDF up to 10 MB.");
  const data = new Uint8Array(await file.arrayBuffer());
  if (!new TextDecoder().decode(data.subarray(0, 8)).startsWith("%PDF-")) throw new Error("The file is not a PDF.");
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist/legacy/build/pdf.mjs"), import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({data, stopAtErrors: true, maxImageSize: 16000000, useWasm: false,
    useWorkerFetch: false, enableXfa: false, disableWorkerRendering: true});
  try {
    const pdf = await task.promise;
    if (!pdf.numPages || pdf.numPages > maxPages) throw new Error("Choose a PDF with 1 to 8 pages.");
    if (await pdf.hasJSActions() || (await pdf.getAttachments())?.size || (await pdf.getFieldObjects())?.size) {
      throw new Error("Choose a plain PDF without scripts, forms or attachments.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", {willReadFrequently: true});
    if (!context) throw new Error("This browser cannot create a page preview.");
    const pixels = new Uint8Array(pdf.numPages * pageBytes);
    for (let index=0; index<pdf.numPages; index++) {
      progress("Preparing page " + (index+1) + " of " + pdf.numPages + "…");
      const page = await pdf.getPage(index+1);
      if ((await page.getJSActions())?.size) throw new Error("Remove page scripts before sharing.");
      const base = page.getViewport({scale:1});
      const viewport = page.getViewport({scale:Math.min(width/base.width, height/base.height)});
      await page.render({canvas, viewport, annotationMode: pdfjs.AnnotationMode.DISABLE,
        transform: [1,0,0,1,(width-viewport.width)/2,(height-viewport.height)/2]}).promise;
      const rgba = context.getImageData(0,0,width,height).data;
      const grey = (i: number) => (77*rgba[i]+150*rgba[i+1]+29*rgba[i+2]) >> 12;
      for (let j=0; j<pageBytes; j++) pixels[index*pageBytes+j] = grey(j*8)*16 + grey(j*8+4);
      page.cleanup();
    }
    return pixels;
  } finally {
    await task.destroy();
  }
}
