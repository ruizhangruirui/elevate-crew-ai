import { it } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { cvToText, pdfToText } from "./pdf-text.server";
import { originalCvMetadata } from "./talent-links";
import { talentCvUpload } from "./talent-cv.server";

const CV = "Rui Test, Research Engineer, London. Education: Computer Science. Experience: artificial intelligence, infrastructure, inference and machine learning. ".repeat(5);

function pdfFixture() {
  const stream = `BT /F1 10 Tf 40 740 Td (${CV}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 2000 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let file = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, i) => {
    offsets.push(file.length);
    file += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = file.length;
  file += "xref\n0 6\n0000000000 65535 f \n";
  file += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  file += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return strToU8(file);
}

it("PDF extraction leaves original bytes intact for subsequent upload validation", async () => {
  const bytes = pdfFixture();
  const original = bytes.slice();
  const read = await cvToText(bytes);
  strictEqual(Boolean(read.text?.includes("Rui Test")), true);
  deepStrictEqual(bytes, original);
  deepStrictEqual(originalCvMetadata(bytes, "Rui.pdf"), { filename: "Rui.pdf", contentType: "application/pdf" });
});

it("Talent Pool PDF upload persists the original file and filename for download", async () => {
  const bytes = pdfFixture();
  const base64 = Buffer.from(bytes).toString("base64");
  const saved = await talentCvUpload(base64, "Rui Test.pdf");
  strictEqual(saved.cv_file_name, "Rui Test.pdf");
  strictEqual(saved.cv_file_base64, base64);
  strictEqual(saved.cv_text.includes("Rui Test"), true);
  deepStrictEqual(new Uint8Array(Buffer.from(saved.cv_file_base64, "base64")), bytes);
});

it("the shared PDF reader can read the same original twice", async () => {
  const bytes = pdfFixture();
  const first = await pdfToText(bytes);
  strictEqual(Boolean(first?.includes("Research Engineer")), true);
  strictEqual(await pdfToText(bytes), first);
});

it("Word DOCX extraction preserves the original and format metadata", async () => {
  const bytes = zipSync({ "word/document.xml": strToU8(`<w:document><w:body><w:p><w:r><w:t>${CV}</w:t></w:r></w:p></w:body></w:document>`) });
  const original = bytes.slice();
  const read = await cvToText(bytes);
  strictEqual(Boolean(read.text?.includes("Rui Test")), true);
  deepStrictEqual(bytes, original);
  strictEqual(originalCvMetadata(bytes, "Rui.DOCX").filename, "Rui.DOCX");
});

it("unsupported files remain rejected rather than being treated as CV evidence", async () => {
  deepStrictEqual(await cvToText(strToU8("not a PDF or Word document")), { text: null, reason: "unsupported_format" });
});