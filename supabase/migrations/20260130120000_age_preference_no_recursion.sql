-- =====================================================
-- FIX: Infinite recursion in profiles RLS policies
-- Policies were SELECTing from profiles inside USING(),
-- which re-triggered RLS. Use SECURITY DEFINER helpers
-- so current user's age/prefs are read without RLS.
-- =====================================================

-- Helpers: read current user's row from profiles without triggering RLS (SECURITY DEFINER bypasses RLS)
CREATE OR REPLACE FUNCTION public.get_my_age()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT age FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_age_preference_min()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(age_preference_min, 18) FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_age_preference_max()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(age_preference_max, 100) FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Recreate policies using the helpers (no SELECT from profiles in policy = no recursion)
DROP POLICY IF EXISTS "Users can view profiles in their city" ON public.profiles;

CREATE POLICY "Users can view profiles in their city"
ON public.profiles FOR SELECT
USING (
  city IS NOT NULL
  AND state IS NOT NULL
  AND city = get_user_city(auth.uid())
  AND state = get_user_state(auth.uid())
  AND NOT is_blocked_pair(auth.uid(), user_id)
  AND age BETWEEN get_my_age_preference_min() AND get_my_age_preference_max()
  AND get_my_age() BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
);

DROP POLICY IF EXISTS "Users can view profiles nationwide (age-matched)" ON public.profiles;

CREATE POLICY "Users can view profiles nationwide (age-matched)"
ON public.profiles FOR SELECT
USING (
  user_id != auth.uid()
  AND NOT is_blocked_pair(auth.uid(), user_id)
  AND age BETWEEN get_my_age_preference_min() AND get_my_age_preference_max()
  AND get_my_age() BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
);

DROP POLICY IF EXISTS "Users can view profiles of people who liked them" ON public.profiles;

CREATE POLICY "Users can view profiles of people who liked them"
ON public.profiles FOR SELECT
USING (
  user_id IN (SELECT from_user_id FROM likes WHERE to_user_id = auth.uid())
  AND NOT is_blocked_pair(auth.uid(), user_id)
  AND age BETWEEN get_my_age_preference_min() AND get_my_age_preference_max()
  AND get_my_age() BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
);
