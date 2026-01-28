-- Add location fields to profiles
ALTER TABLE public.profiles 
ADD COLUMN city text,
ADD COLUMN state text;

-- Create a view for browsable profile data (excludes sensitive info like phone)
CREATE VIEW public.browsable_profiles
WITH (security_invoker=on) AS
SELECT 
  id,
  user_id,
  first_name,
  age,
  gender,
  sexual_orientation,
  city,
  state,
  created_at
FROM public.profiles
WHERE city IS NOT NULL AND state IS NOT NULL;

-- Allow authenticated users to view browsable profiles in their city
CREATE POLICY "Users can view profiles in their city"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  city IS NOT NULL 
  AND state IS NOT NULL 
  AND city = (SELECT city FROM public.profiles WHERE user_id = auth.uid())
  AND state = (SELECT state FROM public.profiles WHERE user_id = auth.uid())
);

-- Allow viewing profile photos of users in same city
CREATE POLICY "Users can view photos of users in their city"
ON public.profile_photos
FOR SELECT
TO authenticated
USING (
  user_id IN (
    SELECT p.user_id FROM public.profiles p
    WHERE p.city = (SELECT city FROM public.profiles WHERE user_id = auth.uid())
    AND p.state = (SELECT state FROM public.profiles WHERE user_id = auth.uid())
    AND p.city IS NOT NULL
  )
);