import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { PDFDocument } from "pdf-lib";
import { catalogueFixture } from "./catalogue-fixture.mjs";

test("PDF selection converts visible marks locally and refuses scripts, oversized and disguised files", async () => {
  const canvas = await import("@napi-rs/canvas");
  Object.assign(globalThis,{DOMMatrix:canvas.DOMMatrix,Path2D:canvas.Path2D,ImageData:canvas.ImageData});
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const file = readFileSync("app/resources/contribute/pdf/render.ts","utf8");
  const compiled = ts.transpileModule(file,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const format = catalogueFixture().load("lib/resources/page-format.ts");
  const exports = {};
  const require = (id) => {
    if (id === "@/lib/resources/page-format") return format;
    if (id === "pdfjs-dist/legacy/build/pdf.mjs") return pdfjs;
    if (id.endsWith("worker.min.mjs?url")) return {default:import.meta.resolve("pdfjs-dist/legacy/build/pdf.worker.min.mjs")};
    throw new Error(id);
  };
  new Function("exports","require","document",compiled)(exports,require,{createElement:()=>canvas.createCanvas(1,1)});
  const prepare = (file) => exports.preparePages(file,()=>{});
  const doc = await PDFDocument.create();
  doc.addPage([512,724]).drawRectangle({x:30,y:40,width:120,height:200});
  const pdf = async () => new File([await doc.save()],"guide.pdf");
  const bytes = await prepare(await pdf());
  assert.equal(bytes.length,format.pageBytes);
  assert.ok(bytes.includes(0) && bytes.includes(255));
  await assert.rejects(prepare(new File(["invalid"],"guide.pdf")),/not a PDF/);
  await assert.rejects(prepare({name:"large.pdf",size:format.maxInput+1}),/10 MB/);
  doc.addJavaScript("fixture","void 0");
  await assert.rejects(prepare(await pdf()),/scripts/);
  for(let i=0;i<8;i++) doc.addPage();
  await assert.rejects(prepare(await pdf()),/1 to 8/);
});
