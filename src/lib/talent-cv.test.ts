import { it } from "node:test";
import { deepStrictEqual, strictEqual, rejects } from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { talentCvUpload } from "./talent-cv.server";

it("Talent Pool uploads save the exact original Word bytes and filename with CV text", async () => {
  const text = "Rui Test, Research Engineer, London. Education: Computer Science. Experience: artificial intelligence and infrastructure. ".repeat(5);
  const bytes = zipSync({ "word/document.xml": strToU8(`<w:document><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`) });
  const base64 = Buffer.from(bytes).toString("base64");
  const saved = await talentCvUpload(base64, "Rui Test.docx");
  strictEqual(saved.cv_file_name, "Rui Test.docx");
  strictEqual(saved.cv_file_base64, base64);
  deepStrictEqual(new Uint8Array(Buffer.from(saved.cv_file_base64, "base64")), bytes);
  strictEqual(saved.cv_text.includes("Rui Test"), true);
});

it("replacing a CV without a filename still saves a downloadable original", async () => {
  const bytes = zipSync({ "word/document.xml": strToU8(`<w:document><w:t>${"Original readable CV content. ".repeat(20)}</w:t></w:document>`) });
  const saved = await talentCvUpload(Buffer.from(bytes).toString("base64"));
  strictEqual(saved.cv_file_name, "cv.docx");
  strictEqual(saved.cv_file_base64.length > 0, true);
});

it("does not save unreadable uploads as an original CV", async () => {
  await rejects(talentCvUpload(Buffer.from("not a CV").toString("base64")));
});