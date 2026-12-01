import type { TalentRow } from "./talent-pool";

/** Unquoted spaces/commas separate AND terms; quoted phrases stay together. */
export function talentSearchTerms(query: string): string[] {
  const terms = Array.from(query.normalize("NFKC").toLowerCase().matchAll(/"([^"]*)"|“([^”]*)”|([^\s,，;；"]+)/gu),
    (match) => (match[1] ?? match[2] ?? match[3] ?? "").trim()).filter(Boolean);
  return [...new Set(terms)];
}

export function matchesTalentSearch(talent: TalentRow, terms: readonly string[]): boolean {
  if (!terms.length) return true;
  const fields = [talent.name, talent.email, talent.headline, talent.location,
    talent.current_title, talent.current_company, ...talent.previous_companies,
    ...(talent.education ?? []), ...(talent.previous_roles ?? []), talent.tech_area,
    ...(talent.tech_areas_secondary ?? []), ...talent.tags, ...talent.teamtailor_applied_jobs,
    ...talent.ai_directions.map((direction) => direction.direction)]
    .filter((value): value is string => !!value)
    .map((value) => value.normalize("NFKC").toLowerCase());
  return terms.every((term) => fields.some((field) => field.includes(term)));
}