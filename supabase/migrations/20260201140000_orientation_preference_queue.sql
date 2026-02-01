-- =====================================================
-- ORIENTATION PREFERENCE - QUEUE MATCHING
-- =====================================================
-- Profiles in queue are filtered by mutual orientation/gender fit:
-- - Straight man ↔ straight woman only
-- - Straight woman ↔ straight man only
-- - Gay man ↔ gay man only
-- - Gay woman ↔ gay woman only
-- - Queer ↔ queer only (any gender; non-binary only shown in queer)
-- Null gender/orientation = no match (user must set preferences).
-- =====================================================

-- Helpers: current user's gender and orientation (SECURITY DEFINER, no RLS recursion)
CREATE OR REPLACE FUNCTION public.get_my_gender()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT gender FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_my_sexual_orientation()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT sexual_orientation FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Mutual orientation match (no table access = safe to use in RLS)
CREATE OR REPLACE FUNCTION public.orientation_match(
  my_gender text,
  my_orientation text,
  candidate_gender text,
  candidate_orientation text
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  IF my_gender IS NULL OR my_orientation IS NULL OR candidate_gender IS NULL OR candidate_orientation IS NULL THEN
    RETURN false;
  END IF;
  -- Queer ↔ Queer only (includes non-binary: only shown to/seeing queer)
  IF my_orientation = 'queer' AND candidate_orientation = 'queer' THEN
    RETURN true;
  END IF;
  IF my_orientation = 'queer' OR candidate_orientation = 'queer' THEN
    RETURN false;
  END IF;
  -- Straight man ↔ straight woman
  IF my_orientation = 'straight' AND my_gender = 'man' AND candidate_orientation = 'straight' AND candidate_gender = 'woman' THEN
    RETURN true;
  END IF;
  IF my_orientation = 'straight' AND my_gender = 'woman' AND candidate_orientation = 'straight' AND candidate_gender = 'man' THEN
    RETURN true;
  END IF;
  -- Gay man ↔ gay man
  IF my_orientation = 'gay' AND my_gender = 'man' AND candidate_orientation = 'gay' AND candidate_gender = 'man' THEN
    RETURN true;
  END IF;
  -- Gay woman ↔ gay woman
  IF my_orientation = 'gay' AND my_gender = 'woman' AND candidate_orientation = 'gay' AND candidate_gender = 'woman' THEN
    RETURN true;
  END IF;
  RETURN false;
END;
$$;

-- Local queue: add orientation match to "Users can view profiles in their city"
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
  AND orientation_match(get_my_gender(), get_my_sexual_orientation(), gender, sexual_orientation)
);

-- National queue: add orientation match to nationwide policy
DROP POLICY IF EXISTS "Users can view profiles nationwide (age-matched)" ON public.profiles;

CREATE POLICY "Users can view profiles nationwide (age-matched)"
ON public.profiles FOR SELECT
USING (
  user_id != auth.uid()
  AND NOT is_blocked_pair(auth.uid(), user_id)
  AND age BETWEEN get_my_age_preference_min() AND get_my_age_preference_max()
  AND get_my_age() BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
  AND orientation_match(get_my_gender(), get_my_sexual_orientation(), gender, sexual_orientation)
);

-- Likes: add orientation match so "profiles of people who liked them" also respects orientation
DROP POLICY IF EXISTS "Users can view profiles of people who liked them" ON public.profiles;

CREATE POLICY "Users can view profiles of people who liked them"
ON public.profiles FOR SELECT
USING (
  user_id IN (SELECT from_user_id FROM likes WHERE to_user_id = auth.uid())
  AND NOT is_blocked_pair(auth.uid(), user_id)
  AND age BETWEEN get_my_age_preference_min() AND get_my_age_preference_max()
  AND get_my_age() BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
  AND orientation_match(get_my_gender(), get_my_sexual_orientation(), gender, sexual_orientation)
);
