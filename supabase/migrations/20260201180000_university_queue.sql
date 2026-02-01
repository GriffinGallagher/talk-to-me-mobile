-- =====================================================
-- UNIVERSITY QUEUE: universities table, profile + call_requests links, RLS
-- =====================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Universities table (US schools; logo_url optional, can be populated later)
CREATE TABLE IF NOT EXISTS public.universities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  state_code text,
  logo_url text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(name, state_code)
);

CREATE INDEX IF NOT EXISTS idx_universities_name ON public.universities USING btree (name);
CREATE INDEX IF NOT EXISTS idx_universities_name_trgm ON public.universities USING gin (name gin_trgm_ops);

-- Allow anyone to read universities (for search)
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read universities"
ON public.universities FOR SELECT
USING (true);

-- Add university_id to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS university_id uuid REFERENCES public.universities(id);

CREATE INDEX IF NOT EXISTS idx_profiles_university_id ON public.profiles (university_id);

-- Add university_id to call_requests (for university queue filtering)
ALTER TABLE public.call_requests
ADD COLUMN IF NOT EXISTS university_id uuid REFERENCES public.universities(id);

CREATE INDEX IF NOT EXISTS idx_call_requests_university_id ON public.call_requests (university_id);

-- Helper for RLS: get current user's university_id
CREATE OR REPLACE FUNCTION public.get_user_university_id(user_uuid uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT university_id FROM profiles WHERE user_id = user_uuid LIMIT 1
$$;

-- RLS: Users can view profiles in the same university (for University Queue)
CREATE POLICY "Users can view profiles in same university"
ON public.profiles FOR SELECT
USING (
  university_id IS NOT NULL
  AND university_id = public.get_user_university_id(auth.uid())
  AND NOT is_blocked_pair(auth.uid(), user_id)
  AND age BETWEEN (SELECT COALESCE(pr.age_preference_min, 18) FROM public.profiles pr WHERE pr.user_id = auth.uid()) AND (SELECT COALESCE(pr.age_preference_max, 100) FROM public.profiles pr WHERE pr.user_id = auth.uid())
  AND (SELECT pr.age FROM public.profiles pr WHERE pr.user_id = auth.uid()) BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
);

-- RLS: Users can view profile_photos of users in same university
CREATE POLICY "Users can view photos of users in same university"
ON public.profile_photos FOR SELECT
USING (
  user_id IN (
    SELECT p.user_id
    FROM profiles p
    WHERE p.university_id = public.get_user_university_id(auth.uid())
      AND p.university_id IS NOT NULL
  )
);
