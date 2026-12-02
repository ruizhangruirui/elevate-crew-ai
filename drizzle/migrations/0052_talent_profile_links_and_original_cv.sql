ALTER TABLE public.talent_pool
  ADD COLUMN IF NOT EXISTS personal_website_url text,
  ADD COLUMN IF NOT EXISTS google_scholar_url text,
  ADD COLUMN IF NOT EXISTS cv_file_base64 text,
  ADD COLUMN IF NOT EXISTS cv_file_name text;
COMMENT ON COLUMN public.talent_pool.cv_file_base64 IS 'Original uploaded PDF/DOCX, retrieved only through app-authenticated server function; never included in list responses.';