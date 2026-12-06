import { z } from "zod";
import { normalizeKey } from "./capability";
import type { Skill } from "./talent";
import { fitCandidates } from "./role-ai";
import type { FitResult } from "./ai.functions";

export const personFitInput = z.object({
  roleId: z.string().uuid(),
  personId: z.string().uuid().optional(),
  lang: z.enum(["zh", "en"]).optional(),
  provider: z.enum(["openai", "huawei"]).optional(),
});

/** An explicit person is a single comparison; otherwise only current position holders. */
export function selectFitPeople<T extends { id: string; role_id: string | null; status: string; archived?: boolean | null }>(people: T[], roleId: string, personId?: string) {
  return fitCandidates(people).filter((person) => personId ? person.id === personId : person.role_id === roleId);
}

export type SavedRoleFit = Omit<FitResult, "person_name" | "summary" | "recommendation"> & {
  role_id: string;
  summary: string | null;
  recommendation: string | null;
};

/** Restore saved analysis only for current, visible holders of this position. */
export function savedHolderFits(rows: SavedRoleFit[], people: PersonFitHolder[], roleId: string): FitResult[] {
  const holders = new Map(selectFitPeople(people, roleId).map((person) => [person.id, person]));
  return rows.flatMap((row) => {
    const person = holders.get(row.person_id);
    if (row.role_id !== roleId || !person) return [];
    return [{ ...row, person_name: person.name, summary: row.summary ?? "", recommendation: row.recommendation ?? "" }];
  }).sort((a, b) => b.fit_score - a.fit_score);
}

type PersonFitHolder = { id: string; name: string; role_id: string | null; status: string; archived?: boolean | null };

const levels: Record<string, number> = { working: 1, proficient: 2, advanced: 3, expert: 4 };

/** A missing or unrecognised level is unknown, never a capability deficit. */
export function compareCapabilities(required: Skill[], assessed: Skill[]) {
  return required.filter((r) => r.skill?.trim()).map((requirement) => {
    const matches = assessed.filter((s) => normalizeKey(s.skill) === normalizeKey(requirement.skill));
    const personal = matches.length === 1 ? matches[0] : undefined;
    const target = levels[requirement.level?.toLowerCase()];
    const actual = personal ? levels[personal.level?.toLowerCase()] : undefined;
    const status = target === undefined || actual === undefined ? "unknown" : actual >= target ? "met" : "development";
    return { requirement, personal, status };
  });
}

export function assertFitPersonScope(personId: string | undefined, scope: { personIds: Set<string> } | null) {
  if (personId && scope && !scope.personIds.has(personId)) throw new Error("This person is outside your scope");
}

export function updateAssessedCapability(skills: Skill[], skill: string, level: string | null, evidence?: string) {
  const key = normalizeKey(skill);
  const previous = skills.find((s) => normalizeKey(s.skill) === key);
  const remaining = skills.filter((s) => normalizeKey(s.skill) !== key);
  if (level === null) return remaining;
  const updated = { ...previous, skill: previous?.skill ?? skill, level, ...(evidence === undefined ? {} : { evidence: evidence.trim() }) };
  return [...remaining, updated];
}

type EvidenceRecord = { person_id: string; [key: string]: unknown };
/** Keep evidence person-scoped and send only work-related allowlisted fields. */
export function fitEvidence(personId: string, performance: EvidenceRecord[], achievements: EvidenceRecord[]) {
  return {
    performance_records: performance.filter((r) => r.person_id === personId).map((r) => ({
      period: r["period"], rating: r["rating"], summary: r["summary"], highlights: r["highlights"], improvements: r["improvements"], recorded_on: r["recorded_on"],
    })),
    achievements: achievements.filter((r) => r.person_id === personId).map((r) => ({
      kind: r["kind"], title: r["title"], detail: r["detail"], effective_on: r["effective_on"],
    })),
  };
}
