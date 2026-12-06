import type { Role, Skill } from "./talent";

export const CAPABILITY_LEVELS = ["Expert", "Advanced", "Proficient"] as const;
export const PRIORITY_LEVELS = ["High", "Medium", "Low"] as const;

export function normalizeCapabilities(value: unknown): Skill[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const skill = typeof row["skill"] === "string" ? row["skill"].trim() : "";
    if (!skill) return [];
    const level = typeof row["level"] === "string" && row["level"].trim() ? row["level"].trim() : "Advanced";
    const priority = typeof row["priority"] === "string" && row["priority"].trim() ? row["priority"].trim() : null;
    return [{ skill, level, priority }];
  });
}

export function positionCriticalityOf(role: Pick<Role, "criticality" | "position_criticality">) {
  if (role.position_criticality && (PRIORITY_LEVELS as readonly string[]).includes(role.position_criticality)) {
    return role.position_criticality;
  }
  return role.criticality === "important" ? "Medium" : "High";
}
