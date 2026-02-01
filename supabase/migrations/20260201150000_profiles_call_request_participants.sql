-- Allow users to view profiles of people they have an accepted call request with
-- (so "X accepted your request" can show the actual name)
CREATE POLICY "Users can view profiles of call request participants"
ON public.profiles FOR SELECT
USING (
  user_id IN (
    SELECT to_user_id FROM public.call_requests
    WHERE from_user_id = auth.uid() AND status = 'accepted'
    UNION
    SELECT from_user_id FROM public.call_requests
    WHERE to_user_id = auth.uid() AND status = 'accepted'
  )
);
