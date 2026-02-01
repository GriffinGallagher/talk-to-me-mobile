-- =====================================================
-- AGE PREFERENCE MATCHMAKING - MUTUAL FILTERING
-- =====================================================
-- Matches are only visible when BOTH conditions hold:
-- 1. Candidate's age is within current user's min/max preference
-- 2. Current user's age is within candidate's min/max preference
-- Missing preferences default to 18 (min) and 100 (max).
-- Same-age matches: BETWEEN is inclusive, so edge cases are correct.
-- =====================================================

-- Drop and recreate "Users can view profiles in their city" with mutual age
DROP POLICY IF EXISTS "Users can view profiles in their city" ON public.profiles;

CREATE POLICY "Users can view profiles in their city"
ON public.profiles FOR SELECT
USING (
  city IS NOT NULL
  AND state IS NOT NULL
  AND city = get_user_city(auth.uid())
  AND state = get_user_state(auth.uid())
  AND NOT is_blocked_pair(auth.uid(), user_id)
  -- Mutual age: candidate's age in my range
  AND age BETWEEN (SELECT COALESCE(pr.age_preference_min, 18) FROM public.profiles pr WHERE pr.user_id = auth.uid()) AND (SELECT COALESCE(pr.age_preference_max, 100) FROM public.profiles pr WHERE pr.user_id = auth.uid())
  -- Mutual age: my age in candidate's range
  AND (SELECT pr.age FROM public.profiles pr WHERE pr.user_id = auth.uid()) BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
);

-- National queue: allow viewing any profile that passes block + mutual age (no location filter)
CREATE POLICY "Users can view profiles nationwide (age-matched)"
ON public.profiles FOR SELECT
USING (
  user_id != auth.uid()
  AND NOT is_blocked_pair(auth.uid(), user_id)
  -- Mutual age: candidate's age in my range
  AND age BETWEEN (SELECT COALESCE(pr.age_preference_min, 18) FROM public.profiles pr WHERE pr.user_id = auth.uid()) AND (SELECT COALESCE(pr.age_preference_max, 100) FROM public.profiles pr WHERE pr.user_id = auth.uid())
  -- Mutual age: my age in candidate's range
  AND (SELECT pr.age FROM public.profiles pr WHERE pr.user_id = auth.uid()) BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
);

-- Update "profiles of people who liked them" to also require mutual age
DROP POLICY IF EXISTS "Users can view profiles of people who liked them" ON public.profiles;

CREATE POLICY "Users can view profiles of people who liked them"
ON public.profiles FOR SELECT
USING (
  user_id IN (SELECT from_user_id FROM likes WHERE to_user_id = auth.uid())
  AND NOT is_blocked_pair(auth.uid(), user_id)
  -- Mutual age: candidate's age in my range
  AND age BETWEEN (SELECT COALESCE(pr.age_preference_min, 18) FROM public.profiles pr WHERE pr.user_id = auth.uid()) AND (SELECT COALESCE(pr.age_preference_max, 100) FROM public.profiles pr WHERE pr.user_id = auth.uid())
  -- Mutual age: my age in candidate's range
  AND (SELECT pr.age FROM public.profiles pr WHERE pr.user_id = auth.uid()) BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
);
