import { z } from "zod";

export function safeProfileUrl(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export const profileUrlInput = z.string().trim().max(1000).refine(
  (value) => !value || Boolean(safeProfileUrl(value)),
  "请输入完整的 http/https 链接 / Enter a full http/https URL",
).nullable().optional();

export function originalCvMetadata(bytes: Uint8Array, filename?: string) {
  const pdf = bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70;
  const docx = bytes[0] === 80 && bytes[1] === 75;
  if (!pdf && !docx) throw new Error("仅支持 PDF / DOCX 简历 / Only PDF / DOCX CVs are supported");
  const extension = pdf ? "pdf" : "docx";
  const clean = filename?.split(/[\\/]/).pop()?.replace(/[\u0000-\u001f]/g, "").trim();
  return { filename: clean?.toLowerCase().endsWith(`.${extension}`) ? clean : `cv.${extension}`, contentType: pdf ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
}