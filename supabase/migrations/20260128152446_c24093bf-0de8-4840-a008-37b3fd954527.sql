-- Add call_started_at column to video_calls for timer synchronization
ALTER TABLE public.video_calls 
ADD COLUMN call_started_at timestamp with time zone DEFAULT NULL;

-- Add call_duration_seconds column to store the configured duration
ALTER TABLE public.video_calls 
ADD COLUMN call_duration_seconds integer DEFAULT 30;