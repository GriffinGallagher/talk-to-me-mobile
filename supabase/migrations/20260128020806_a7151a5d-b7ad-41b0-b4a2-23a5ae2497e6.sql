-- Create security definer function to get user's city without triggering RLS
CREATE OR REPLACE FUNCTION public.get_user_city(user_uuid uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT city FROM profiles WHERE user_id = user_uuid LIMIT 1
$$;

-- Create security definer function to get user's state without triggering RLS
CREATE OR REPLACE FUNCTION public.get_user_state(user_uuid uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT state FROM profiles WHERE user_id = user_uuid LIMIT 1
$$;

-- Drop the problematic policy
DROP POLICY IF EXISTS "Users can view profiles in their city" ON public.profiles;

-- Recreate the policy using the security definer functions
CREATE POLICY "Users can view profiles in their city" 
ON public.profiles 
FOR SELECT 
USING (
  (city IS NOT NULL) 
  AND (state IS NOT NULL) 
  AND (city = public.get_user_city(auth.uid())) 
  AND (state = public.get_user_state(auth.uid()))
);

-- Also fix the profile_photos policy that has the same issue
DROP POLICY IF EXISTS "Users can view photos of users in their city" ON public.profile_photos;

CREATE POLICY "Users can view photos of users in their city" 
ON public.profile_photos 
FOR SELECT 
USING (
  user_id IN (
    SELECT p.user_id
    FROM profiles p
    WHERE p.city = public.get_user_city(auth.uid())
      AND p.state = public.get_user_state(auth.uid())
      AND p.city IS NOT NULL
  )
);