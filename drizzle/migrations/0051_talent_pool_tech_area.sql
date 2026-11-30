ALTER TABLE public.talent_pool ADD COLUMN IF NOT EXISTS tech_area text;
ALTER TABLE public.talent_pool ADD COLUMN IF NOT EXISTS tech_areas_secondary text[] NOT NULL DEFAULT '{}';
COMMENT ON COLUMN public.talent_pool.tech_area IS 'AI-assigned primary tech area from the fixed Talent Map catalog.';