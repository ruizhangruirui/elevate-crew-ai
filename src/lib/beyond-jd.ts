import { z } from "zod";

export type ContributionSource = "capability" | "performance" | "achievement" | "team_achievement";
export type ContributionEvidence = { id: string; source: ContributionSource; text: string; date: string | null };
export type BeyondJdContribution = {
  contribution: string;
  value: string;
  evidence_id: string;
  evidence_quote: string;
  source: ContributionSource;
  date: string | null;
};
type RecordRow = { [key: string]: unknown };
type TeamRow = { id: string; title: string; note: string | null; achieved_on: string };
type Contributor = { person_id: string; achievement_id: string };
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";

/** Only explicit personal evidence and linked team participation can establish added contribution. */
export function contributionEvidence(
  person: { id: string; performance?: string | null; assessed_skills?: unknown },
  performance: RecordRow[], achievements: RecordRow[], teams: TeamRow[] = [], contributors: Contributor[] = [],
): ContributionEvidence[] {
  const records: ContributionEvidence[] = [];
  const add = (source: ContributionSource, body: string, date: string | null = null) => {
    if (body.trim()) records.push({ id: `${source}:${records.length}`, source, text: body.trim(), date });
  };
  for (const item of Array.isArray(person.assessed_skills) ? person.assessed_skills : []) {
    const parsed = z.object({ skill: z.string(), evidence: z.string().nullish() }).safeParse(item);
    if (parsed.success && text(parsed.data.evidence)) add("capability", `${parsed.data.skill}: ${text(parsed.data.evidence)}`);
  }
  add("performance", text(person.performance));
  for (const row of performance.filter((r) => r["person_id"] === person.id)) {
    const body = [row["summary"], row["highlights"], row["improvements"]].map(text).filter(Boolean).join("\n");
    add("performance", body, text(row["recorded_on"]) || text(row["period"]) || null);
  }
  for (const row of achievements.filter((r) => r["person_id"] === person.id)) {
    // Promotions alone are not proof of additional delivered work.
    if (row["kind"] === "promotion" && !text(row["detail"])) continue;
    add("achievement", [row["title"], row["detail"]].map(text).filter(Boolean).join("\n"), text(row["effective_on"]) || null);
  }
  const linked = new Set(contributors.filter((row) => row.person_id === person.id).map((row) => row.achievement_id));
  for (const team of teams.filter((row) => linked.has(row.id))) {
    add("team_achievement", [team.title, team.note].map(text).filter(Boolean).join("\n"), team.achieved_on);
  }
  return records;
}

const draft = z.object({
  contribution: z.string().trim().min(1).max(500),
  value: z.string().trim().min(1).max(700),
  evidence_id: z.string().max(100),
  evidence_quote: z.string().trim().min(8).max(1500),
});
const normalize = (value: string) => value.replace(/\s+/g, " ").trim().toLowerCase();

/** Reject unsupported or other-person citations before saving or displaying added value. */
export function validateBeyondJd(items: unknown, evidence: ContributionEvidence[]): BeyondJdContribution[] {
  if (!Array.isArray(items)) return [];
  const sources = new Map(evidence.map((row) => [row.id, row]));
  const seen = new Set<string>();
  const valid: BeyondJdContribution[] = [];
  for (const item of items) {
    const parsed = draft.safeParse(item);
    if (!parsed.success) continue;
    const source = sources.get(parsed.data.evidence_id);
    if (!source || !normalize(source.text).includes(normalize(parsed.data.evidence_quote))) continue;
    const key = normalize(parsed.data.contribution);
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push({ ...parsed.data, source: source.source, date: source.date });
    if (valid.length === 4) break;
  }
  return valid;
}