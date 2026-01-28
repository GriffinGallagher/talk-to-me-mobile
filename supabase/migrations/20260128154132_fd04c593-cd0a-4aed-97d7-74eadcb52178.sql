-- Allow users to view profiles of people who have liked them
CREATE POLICY "Users can view profiles of people who liked them"
ON public.profiles
FOR SELECT
USING (
  user_id IN (
    SELECT from_user_id 
    FROM public.likes 
    WHERE to_user_id = auth.uid()
  )
);