-- Allow users to delete likes they received
CREATE POLICY "Users can delete likes they received"
ON public.likes
FOR DELETE
USING (auth.uid() = to_user_id);