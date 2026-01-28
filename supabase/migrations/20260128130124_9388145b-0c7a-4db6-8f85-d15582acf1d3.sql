-- Add unique constraint on call_request_id to enable proper upsert behavior
ALTER TABLE public.video_calls 
ADD CONSTRAINT video_calls_call_request_id_unique UNIQUE (call_request_id);