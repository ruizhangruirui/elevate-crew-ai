import { z } from "zod";

export const talentNameInput = z.string().trim().max(200).default("");

/** Names must be fully present in the CV, not guessed from an email or file name. */
export function verifiedCvName(value: string | null | undefined, cv: string): string {
  const name = value?.trim().slice(0, 200) ?? "";
  const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const needle = normalize(name);
  return needle && ` ${normalize(cv)} `.includes(` ${needle} `) ? name : "";
}

/** Require the full location and its supporting passage, not fuzzy geographic guesses. */
export function verifiedCvLocation(value: string | null | undefined, evidence: string | null | undefined, cv: string): string | null {
  const location = value?.trim().slice(0, 200) ?? "";
  const normalize = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const passage = normalize(evidence ?? "");
  const parts = normalize(location).split(" ").filter(Boolean);
  if (!parts.length || !passage || !` ${normalize(cv)} `.includes(` ${passage} `)) return null;
  return parts.every((part) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(part) ? passage.includes(part) : ` ${passage} `.includes(` ${part} `)) ? location : null;
}