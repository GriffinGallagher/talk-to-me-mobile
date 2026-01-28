-- Create video_calls table to track Daily rooms
CREATE TABLE public.video_calls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  call_request_id UUID NOT NULL REFERENCES public.call_requests(id) ON DELETE CASCADE,
  daily_room_name TEXT NOT NULL,
  daily_room_url TEXT NOT NULL,
  participant_1 UUID NOT NULL,
  participant_2 UUID NOT NULL,
  queue_type TEXT NOT NULL DEFAULT 'local',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.video_calls ENABLE ROW LEVEL SECURITY;

-- Policies for video_calls
CREATE POLICY "Participants can view their video calls"
ON public.video_calls
FOR SELECT
USING (auth.uid() = participant_1 OR auth.uid() = participant_2);

CREATE POLICY "System can create video calls"
ON public.video_calls
FOR INSERT
WITH CHECK (auth.uid() = participant_1 OR auth.uid() = participant_2);

CREATE POLICY "Participants can update their video calls"
ON public.video_calls
FOR UPDATE
USING (auth.uid() = participant_1 OR auth.uid() = participant_2);