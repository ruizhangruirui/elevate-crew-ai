export type ResearchSample = { id: string; text: string };
export type ResearchAreaProposal = { name: string; evidence: { sample_id: string; quote: string }[] };

const normalized = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

/** Synced records can retain a Manual label after email deduplication. */
export function isManualMapTalent(talent: { source: string | null; teamtailor_candidate_id: string | null }): boolean {
  return talent.source === "Manual" && !talent.teamtailor_candidate_id;
}

/** Every Talent Map view, insight and export starts from this same manually maintained set. */
export function manualMapTalents<T extends { source: string | null; teamtailor_candidate_id: string | null }>(talents: T[]): T[] {
  return talents.filter(isManualMapTalent);
}

/** Accept only proposed areas backed by a verbatim quote from a supplied CV. */
export function verifiedResearchAreas(proposals: ResearchAreaProposal[], samples: ResearchSample[]): string[] {
  const sources = new Map(samples.map((sample) => [sample.id, normalized(sample.text)]));
  const seen = new Set<string>();
  const names: string[] = [];
  for (const proposal of proposals) {
    const name = proposal.name.trim();
    if (!name || name.length > 60 || seen.has(normalized(name))) continue;
    const supported = proposal.evidence.some((item) => {
      const quote = normalized(item.quote);
      return quote.length >= 12 && sources.get(item.sample_id)?.includes(quote);
    });
    if (!supported) continue;
    seen.add(normalized(name));
    names.push(name);
  }
  return names.slice(0, 15);
}

/** Catalog changes must not silently remove already classified people from the map. */
export function researchAreasWithCoverage(areas: string[], talents: { archived: boolean; tech_area?: string | null; tech_areas_secondary?: string[] }[]): string[] {
  const names = new Map<string, string>();
  for (const area of [...areas, ...talents.filter((t) => !t.archived).flatMap((t) => [t.tech_area ?? "", ...(t.tech_areas_secondary ?? [])])]) {
    const name = area.trim();
    if (name && !names.has(normalized(name))) names.set(normalized(name), name);
  }
  return [...names.values()];
}