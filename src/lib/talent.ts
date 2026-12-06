import { db as supabase } from "@/lib/db-client";

export type Criticality = "strategic_critical" | "critical" | "important";

export type Org = {
  id: string;
  name: string;
  tagline: string | null;
  description: string | null;
  tags: string[];
};

export type Direction = {
  id: string;
  org_id: string;
  title: string;
  description: string | null;
  sort_order: number;
  archived: boolean;
};

export type Skill = { skill: string; level: string; priority?: string | null; evidence?: string | null };

export type Role = {
  id: string;
  direction_id: string;
  org_node_id?: string | null;
  title: string;
  job_title?: string | null;
  description: string | null;
  level_min: number;
  level_max: number;
  target_count: number;
  criticality: string;
  sort_order: number;
  archived: boolean;
  domains: string[];
  knowledge: string[];
  leadership: string[];
  experience: string[];
  skills: Skill[];
  kpa: string | null;
  recommended_action: string[];
  employment_mode?: string | null;
  contract_type?: string | null;
  recruiting_only?: boolean;
  recruiting_archived?: boolean;
  location?: string | null;
  recruiter_person_id?: string | null;
  supervisor_person_id?: string | null;
  approval_status?: string;
  approval_request?: ApprovalRequest | null;
  requested_by?: string | null;
  job_family?: string | null;
  seniority?: string | null;
  department?: string | null;
  position_type?: string | null;
  position_status?: string;
  position_criticality?: string | null;
  talent_scarcity?: string | null;
  replacement_difficulty?: string | null;
  time_to_competence?: string | null;
  succession_required?: boolean | null;
  expected_outcomes_6m?: string[];
  expected_outcomes_12m?: string[];
  assessment_dimensions?: string[];
};

export type ApprovalRequest =
  | { kind: "assign"; person_id: string }
  | { kind: "sourcing"; recruiter: string; supervisor: string; visible_to: string[] };

export type Person = {
  id: string;
  org_id: string;
  role_id: string | null;
  appointed_role_title?: string | null;
  org_node_id?: string | null;
  name: string;
  staff_id?: string | null;
  offer_title?: string | null;
  hire_date?: string | null;
  fixed_term?: boolean;
  contract_end_on?: string | null;
  contract_duration_months?: number | null;
  project_code?: string | null;
  approved_offer_id?: string | null;
  location?: string | null;
  level: number | null;
  status: string;
  note: string | null;
  contract_type?: string | null;
  importance?: string | null;
  is_leader?: boolean | null;
  is_plr?: boolean | null;
  supervisor_id?: string | null;
  workload_pct?: number | null;
  company_email?: string | null;
  personal_email?: string | null;
  address?: string | null;
  tags?: string[];
  assessed_skills?: Skill[];
  performance?: string | null;
  tenure_months?: number | null;
  prior_experience?: string[];
  readiness?: string;
  attrition_risk?: string;
  archived?: boolean | null;
  archived_at?: string | null;
};

export const criticalityLabel: Record<string, string> = {
  strategic_critical: "Strategic Critical",
  critical: "Critical",
  important: "Important",
};

export function fetchWorkspace() {
  return loadWorkspace(false);
}

export function fetchRecruitingWorkspace() {
  return loadWorkspace(true);
}

async function loadWorkspace(includeRecruiting: boolean) {
  const [orgs, directions, roles, people] = await Promise.all([
    supabase.from("orgs").select("*").limit(1),
    supabase.from("directions").select("*").eq("archived", false).order("sort_order"),
    supabase.from("roles").select("*").eq("archived", false).order("sort_order"),
    supabase.from("people").select("*").eq("archived", false).order("created_at"),
  ]);

  const err = orgs.error || directions.error || roles.error || people.error;
  if (err) throw err;

  return {
    org: (orgs.data?.[0] ?? null) as Org | null,
    directions: (directions.data ?? []) as Direction[],
    roles: ((roles.data ?? []) as unknown[])
      .filter((r) => {
        const x = r as { recruiting_only?: boolean; recruiting_archived?: boolean };
        return includeRecruiting ? !x.recruiting_archived : !x.recruiting_only;
      })
      .map((r) => {
      const row = r as Record<string, unknown>;
      return { ...row, skills: Array.isArray(row["skills"]) ? row["skills"] : [] } as Role;
    }),
    people: ((people.data ?? []) as unknown[]).map((p) => {
      const row = p as Record<string, unknown>;
      return {
        ...row,
        assessed_skills: Array.isArray(row["assessed_skills"]) ? row["assessed_skills"] : [],
      } as Person;
    }),
  };
}

export function coverageOf(role: Role, people: Person[]) {
  const filled = people.filter((p) => p.role_id === role.id && p.status === "onboard").length;
  const gap = Math.max(0, role.target_count - filled);
  const state = gap === 0 ? "full" : filled === 0 ? "empty" : "partial";
  return { filled, gap, state } as const;
}
export const ROLE_CONTRACT_TYPES = ["employee", "leased", "intern"] as const;
export type RoleContractType = (typeof ROLE_CONTRACT_TYPES)[number];
export const roleContractOf = (r: { contract_type?: string | null }): RoleContractType =>
  (ROLE_CONTRACT_TYPES as readonly string[]).includes(r.contract_type ?? "") ? (r.contract_type as RoleContractType) : "employee";

