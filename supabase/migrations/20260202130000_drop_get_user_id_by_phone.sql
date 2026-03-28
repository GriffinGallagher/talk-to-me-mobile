-- Remove phone-based login lookup (number entry + code verification flow removed).
REVOKE EXECUTE ON FUNCTION public.get_user_id_by_phone(text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_user_id_by_phone(text) FROM authenticated;
DROP FUNCTION IF EXISTS public.get_user_id_by_phone(text);
