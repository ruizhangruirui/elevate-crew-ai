import { it } from "node:test";
import { strictEqual, deepStrictEqual, throws } from "node:assert/strict";
import { safeProfileUrl, profileUrlInput, originalCvMetadata } from "./talent-links";

it("accepts optional personal website and Google Scholar HTTPS links", () => {
  strictEqual(profileUrlInput.parse("https://scholar.google.com/citations?user=example"), "https://scholar.google.com/citations?user=example");
  strictEqual(profileUrlInput.parse(""), "");
  strictEqual(profileUrlInput.parse(null), null);
  strictEqual(safeProfileUrl("https://research.example.org/"), "https://research.example.org/");
});
it("does not expose unsafe or credential-bearing profile links", () => {
  for (const value of ["javascript:alert(1)", "data:text/html,hi", "https://user:password@example.org", "not a url"]) {
    strictEqual(safeProfileUrl(value), null);
    throws(() => profileUrlInput.parse(value));
  }
});
it("preserves an original PDF filename and content type", () => {
  deepStrictEqual(originalCvMetadata(new Uint8Array([37, 80, 68, 70]), "Rui Zhang.pdf"), { filename: "Rui Zhang.pdf", contentType: "application/pdf" });
});
it("preserves original DOCX format instead of exporting extracted text", () => {
  deepStrictEqual(originalCvMetadata(new Uint8Array([80, 75, 3, 4]), "Rui.docx"), { filename: "Rui.docx", contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  throws(() => originalCvMetadata(new Uint8Array([0, 1, 2, 3])));
});