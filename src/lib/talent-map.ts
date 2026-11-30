/** Talent Map: fixed mid-level tech areas and company × area aggregation (client-safe). */
export const DEFAULT_TECH_AREAS = [
  "AI Inference & Serving",
  "AI Infrastructure & Systems",
  "LLM & Foundation Models",
  "Computer Vision & Multimodal",
  "Speech & Audio",
  "Recommendation & Search",
  "Robotics & Embodied AI",
  "Data Engineering & Platforms",
  "Chips, Compilers & HPC",
  "AI Safety & Evaluation",
] as const;

export const TECH_AREA_CATALOG_KEY = "talent_map_areas";

export function parseAreas(raw: string | null | undefined): string[] {
  try {
    const v = JSON.parse(raw ?? "") as unknown;
    const list = Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean))].slice(0, 15) : [];
    return list.length ? list : [...DEFAULT_TECH_AREAS];
  } catch { return [...DEFAULT_TECH_AREAS]; }
}

/** Keep only catalog areas (case-insensitive), returning the catalog spelling. */
export function pickArea(value: string | null | undefined, areas: string[]): string | null {
  const v = value?.trim().toLowerCase();
  return (v && areas.find((a) => a.toLowerCase() === v)) || null;
}

const ALIASES: Record<string, string> = {
  alphabet: "Google", google: "Google", meta: "Meta", "google llc": "Google", "google inc": "Google", "google research": "Google", "google brain": "Google", deepmind: "Google DeepMind",
  "meta platforms": "Meta", facebook: "Meta", "meta ai": "Meta", fair: "Meta", "nvidia corporation": "NVIDIA", nvidia: "NVIDIA",
  "microsoft research": "Microsoft", "amazon web services": "Amazon", aws: "Amazon", "huawei technologies": "Huawei",
};

/** Normalize employer names so "Google LLC" and "Google" land on one row. */
export function normalizeCompany(name: string | null | undefined): string | null {
  const raw = name?.trim();
  if (!raw) return null;
  const k = raw.toLowerCase().replace(/[.,]/g, "").replace(/\s+(inc|llc|ltd|gmbh|ag|corp|corporation|co|sa|bv|plc)$/i, "").trim();
  const alias = ALIASES[k];
  if (alias) return alias;
  const cleaned = raw.replace(/[.,]?\s+(Inc|LLC|Ltd|GmbH|AG|Corp|Co|SA|BV|PLC)\.?$/i, "").trim();
  return cleaned || raw;
}

export type MapTalent = { id: string; current_company: string | null; previous_companies?: string[]; tech_area?: string | null; tech_areas_secondary?: string[]; archived: boolean };

/** Technical coverage counts each person once per area, including secondary expertise. */
export function buildTechLandscape<T extends MapTalent>(talents: T[], areas: string[]) {
  const live = talents.filter((t) => !t.archived);
  return areas.map((area) => {
    const people = live.filter((t) => [t.tech_area, ...(t.tech_areas_secondary ?? [])].some((a) => pickArea(a, areas) === area));
    const companies = new Map<string, number>();
    for (const t of people) {
      const company = normalizeCompany(t.current_company);
      if (company) companies.set(company, (companies.get(company) ?? 0) + 1);
    }
    return { area, people, companies: [...companies].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) };
  });
}

export function buildMatrix<T extends MapTalent>(talents: T[], areas: string[]) {
  const live = talents.filter((t) => !t.archived);
  const placed = live.filter((t) => t.tech_area && normalizeCompany(t.current_company));
  const cells = new Map<string, T[]>();
  const totals = new Map<string, number>();
  for (const t of placed) {
    const co = normalizeCompany(t.current_company);
    if (!co) continue;
    const area = pickArea(t.tech_area, areas) ?? "Other";
    const key = `${co}\u0000${area}`;
    cells.set(key, [...(cells.get(key) ?? []), t]);
    totals.set(co, (totals.get(co) ?? 0) + 1);
  }
  const companies = [...totals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
  const cols = [...areas, ...(placed.some((t) => !pickArea(t.tech_area, areas)) ? ["Other"] : [])];
  return { companies, cols, totals, cell: (co: string, area: string) => cells.get(`${co}\u0000${area}`) ?? [], placed: placed.length, unplaced: live.length - placed.length };
}

/** Previous → current employer moves, most frequent first. */
export function companyMoves(talents: MapTalent[], limit = 10) {
  const m = new Map<string, number>();
  for (const t of talents) {
    if (t.archived) continue;
    const to = normalizeCompany(t.current_company);
    const from = normalizeCompany(t.previous_companies?.[0]);
    if (!to || !from || to === from) continue;
    const k = `${from} → ${to}`;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([route, count]) => ({ route, count }));
}
