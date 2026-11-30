import { z } from "zod";

export const talentNameInput = z.string().trim().max(200).default("");

/** Names must be fully present in the CV, not guessed from an email or file name. */
export function verifiedCvName(value: string | null | undefined, cv: string): string {
  const name = value?.trim().slice(0, 200) ?? "";
  const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const needle = normalize(name);
  return needle && ` ${normalize(cv)} `.includes(` ${needle} `) ? name : "";
}