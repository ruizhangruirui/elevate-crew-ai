import { cvToText } from "./pdf-text.server";
import { originalCvMetadata } from "./talent-links";

/** Both Talent Pool upload paths persist the original, not just its AI text. */
export async function talentCvUpload(base64: string, filename?: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  if (bytes.byteLength > 10 * 1024 * 1024) throw new Error("简历不能超过 10 MB / CV must be 10 MB or smaller.");
  const metadata = originalCvMetadata(bytes, filename);
  const read = await cvToText(bytes);
  if (!read.text) throw new Error("无法读取简历，请上传带文字的 PDF / Word (.docx)，或粘贴简历文字。 / No readable CV text; upload a text PDF/.docx or paste CV text.");
  return { cv_text: read.text, cv_file_base64: base64, cv_file_name: metadata.filename };
}