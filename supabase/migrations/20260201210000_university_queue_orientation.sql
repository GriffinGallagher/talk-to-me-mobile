-- =====================================================
-- UNIVERSITY QUEUE: add sexual orientation matching
-- Same as Local/National: only show profiles that match
-- orientation_match(get_my_gender(), get_my_sexual_orientation(), gender, sexual_orientation)
-- =====================================================

DROP POLICY IF EXISTS "Users can view profiles in same university" ON public.profiles;

CREATE POLICY "Users can view profiles in same university"
ON public.profiles FOR SELECT
USING (
  university_id IS NOT NULL
  AND university_id = public.get_user_university_id(auth.uid())
  AND NOT is_blocked_pair(auth.uid(), user_id)
  AND age BETWEEN get_my_age_preference_min() AND get_my_age_preference_max()
  AND get_my_age() BETWEEN COALESCE(age_preference_min, 18) AND COALESCE(age_preference_max, 100)
  AND orientation_match(get_my_gender(), get_my_sexual_orientation(), gender, sexual_orientation)
);
