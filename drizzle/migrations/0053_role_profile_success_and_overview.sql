ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS job_family text;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS seniority text;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS position_type text;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS position_status text NOT NULL DEFAULT 'Active';
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS position_criticality text;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS talent_scarcity text;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS replacement_difficulty text;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS time_to_competence text;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS succession_required boolean;
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS expected_outcomes_6m text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS expected_outcomes_12m text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS assessment_dimensions text[] NOT NULL DEFAULT '{}';
UPDATE public.roles
SET position_criticality = CASE
  WHEN criticality IN ('strategic_critical', 'critical') THEN 'High'
  ELSE 'Medium'
END
WHERE position_criticality IS NULL;
COMMENT ON COLUMN public.roles.position_criticality IS 'Human-reviewed strategic position criticality: High, Medium, or Low; distinct from legacy coverage weighting.';