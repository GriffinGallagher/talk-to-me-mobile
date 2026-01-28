-- =====================================================
-- BLOCKED USER ISOLATION - COMPREHENSIVE RLS POLICIES
-- =====================================================

-- 1. Create security definer function to check if two users have blocked each other
CREATE OR REPLACE FUNCTION public.is_blocked_pair(user_a uuid, user_b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM blocks
    WHERE (blocker_id = user_a AND blocked_user_id = user_b)
       OR (blocker_id = user_b AND blocked_user_id = user_a)
  )
$$;

-- 2. Create function to get blocked user IDs for a given user (both directions)
CREATE OR REPLACE FUNCTION public.get_blocked_user_ids(user_uuid uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT blocked_user_id FROM blocks WHERE blocker_id = user_uuid
  UNION
  SELECT blocker_id FROM blocks WHERE blocked_user_id = user_uuid
$$;

-- =====================================================
-- PROFILES TABLE - Update RLS to exclude blocked users
-- =====================================================

-- Drop existing SELECT policies on profiles
DROP POLICY IF EXISTS "Users can view profiles in their city" ON public.profiles;
DROP POLICY IF EXISTS "Users can view profiles of people who liked them" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

-- Recreate with block exclusions
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can view profiles in their city"
ON public.profiles FOR SELECT
USING (
  city IS NOT NULL 
  AND state IS NOT NULL 
  AND city = get_user_city(auth.uid()) 
  AND state = get_user_state(auth.uid())
  AND NOT is_blocked_pair(auth.uid(), user_id)
);

CREATE POLICY "Users can view profiles of people who liked them"
ON public.profiles FOR SELECT
USING (
  user_id IN (
    SELECT from_user_id FROM likes WHERE to_user_id = auth.uid()
  )
  AND NOT is_blocked_pair(auth.uid(), user_id)
);

-- =====================================================
-- PROFILE_PHOTOS TABLE - Update RLS to exclude blocked users
-- =====================================================

DROP POLICY IF EXISTS "Users can view photos of users in their city" ON public.profile_photos;
DROP POLICY IF EXISTS "Users can view their own profile photos" ON public.profile_photos;

CREATE POLICY "Users can view their own profile photos"
ON public.profile_photos FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can view photos of users in their city"
ON public.profile_photos FOR SELECT
USING (
  user_id IN (
    SELECT p.user_id FROM profiles p
    WHERE p.city = get_user_city(auth.uid())
      AND p.state = get_user_state(auth.uid())
      AND p.city IS NOT NULL
  )
  AND NOT is_blocked_pair(auth.uid(), user_id)
);

-- =====================================================
-- CALL_REQUESTS TABLE - Prevent blocked user interactions
-- =====================================================

DROP POLICY IF EXISTS "Users can create requests" ON public.call_requests;
DROP POLICY IF EXISTS "Users can view their own requests" ON public.call_requests;
DROP POLICY IF EXISTS "Users can update relevant requests" ON public.call_requests;

-- Prevent creating requests to blocked users
CREATE POLICY "Users can create requests"
ON public.call_requests FOR INSERT
WITH CHECK (
  auth.uid() = from_user_id
  AND NOT is_blocked_pair(from_user_id, to_user_id)
);

-- Only view requests where neither party has blocked the other
CREATE POLICY "Users can view their own requests"
ON public.call_requests FOR SELECT
USING (
  (auth.uid() = from_user_id OR auth.uid() = to_user_id)
  AND NOT is_blocked_pair(from_user_id, to_user_id)
);

-- Only update requests where neither party has blocked the other
CREATE POLICY "Users can update relevant requests"
ON public.call_requests FOR UPDATE
USING (
  (auth.uid() = from_user_id OR auth.uid() = to_user_id)
  AND NOT is_blocked_pair(from_user_id, to_user_id)
);

-- =====================================================
-- LIKES TABLE - Prevent blocked user like visibility
-- =====================================================

DROP POLICY IF EXISTS "Users can create likes" ON public.likes;
DROP POLICY IF EXISTS "Users can view likes they sent or received" ON public.likes;

-- Prevent creating likes to blocked users
CREATE POLICY "Users can create likes"
ON public.likes FOR INSERT
WITH CHECK (
  auth.uid() = from_user_id
  AND NOT is_blocked_pair(from_user_id, to_user_id)
);

-- Only view likes where neither party has blocked the other
CREATE POLICY "Users can view likes they sent or received"
ON public.likes FOR SELECT
USING (
  (auth.uid() = from_user_id OR auth.uid() = to_user_id)
  AND NOT is_blocked_pair(from_user_id, to_user_id)
);

-- =====================================================
-- VIDEO_CALLS TABLE - Prevent blocked users from viewing/updating calls
-- Note: Existing active calls are NOT affected (per requirements)
-- =====================================================

DROP POLICY IF EXISTS "Participants can view their video calls" ON public.video_calls;
DROP POLICY IF EXISTS "Participants can update their video calls" ON public.video_calls;
DROP POLICY IF EXISTS "System can create video calls" ON public.video_calls;

-- For SELECT: Allow viewing own calls, but block isolation for non-active calls
-- Active calls are still visible (don't break ongoing calls)
CREATE POLICY "Participants can view their video calls"
ON public.video_calls FOR SELECT
USING (
  (auth.uid() = participant_1 OR auth.uid() = participant_2)
  AND (
    status = 'active'
    OR NOT is_blocked_pair(participant_1, participant_2)
  )
);

-- For UPDATE: Allow updating own calls, but block isolation for non-active calls
CREATE POLICY "Participants can update their video calls"
ON public.video_calls FOR UPDATE
USING (
  (auth.uid() = participant_1 OR auth.uid() = participant_2)
  AND (
    status = 'active'
    OR NOT is_blocked_pair(participant_1, participant_2)
  )
);

-- For INSERT: Prevent creating calls between blocked users
CREATE POLICY "System can create video calls"
ON public.video_calls FOR INSERT
WITH CHECK (
  (auth.uid() = participant_1 OR auth.uid() = participant_2)
  AND NOT is_blocked_pair(participant_1, participant_2)
);