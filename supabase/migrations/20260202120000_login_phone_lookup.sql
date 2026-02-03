-- =====================================================
-- LOGIN: allow unauthenticated check "does this phone exist?"
-- RLS on profiles blocks anonymous SELECT; login needs to look up by phone.
-- SECURITY DEFINER function bypasses RLS so only user_id is returned (no PII).
-- =====================================================

CREATE OR REPLACE FUNCTION public.get_user_id_by_phone(phone_number text)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT user_id FROM public.profiles WHERE profiles.phone_number = phone_number LIMIT 1
$$;

COMMENT ON FUNCTION public.get_user_id_by_phone(text) IS
  'Login flow: returns user_id if a profile exists with this phone_number; used by anonymous client before sending OTP.';

-- Allow anonymous (and authenticated) to call so login page can check account existence
GRANT EXECUTE ON FUNCTION public.get_user_id_by_phone(text) TO anon;
GRANT EXECUTE ON FUNCTION public.get_user_id_by_phone(text) TO authenticated;
