import { buildTechLandscape, normalizeCompany, type MapTalent } from "./talent-map";
import { manualMapTalents } from "./research-areas";

export type MapInsightTalent = MapTalent & { source: string | null; teamtailor_candidate_id: string | null };

/** Aggregate only manually maintained talent; identities and CV text never enter the model payload. */
export function mapInsightSample(talents: MapInsightTalent[], catalog: string[], area: string | null, company: string | null) {
  const live = manualMapTalents(talents).filter((t) => !t.archived && (!company || normalizeCompany(t.current_company) === company));
  const landscape = buildTechLandscape(live, catalog).filter((item) => !area || item.area === area);
  const classified = new Set(landscape.flatMap((item) => item.people.map((t) => t.id)));
  const cells = landscape.flatMap((item) => item.companies.map(([co, count]) => ({ company: co, area: item.area, count })));
  const companies = [...new Set(cells.map((cell) => cell.company))].map((co) => ({
    company: co,
    total: new Set(live.filter((t) => classified.has(t.id) && normalizeCompany(t.current_company) === co).map((t) => t.id)).size,
    areas: cells.filter((cell) => cell.company === co).map(({ area: name, count }) => ({ area: name, count })),
  }));
  return { sample: classified.size, companies, counting: "Unique people per company and per area. Primary and secondary areas overlap; area counts must not be added together." };
}

export type MapInsight = { company: string; text: string; areas: string[] };

export function validateMapInsights(insights: MapInsight[], sample: ReturnType<typeof mapInsightSample>) {
  return insights.filter((item) => {
    const company = sample.companies.find((co) => co.company === item.company);
    return company && item.areas.length > 0 && item.areas.every((area) => company.areas.some((entry) => entry.area === area));
  }).slice(0, 3).map((item) => ({ ...item, text: item.text.slice(0, 300) }));
}