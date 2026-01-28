-- Add queue_type column to call_requests to track which queue the request came from
ALTER TABLE public.call_requests 
ADD COLUMN queue_type TEXT NOT NULL DEFAULT 'local' CHECK (queue_type IN ('local', 'national'));

-- Add location columns to track where the request was made (for local queue filtering)
ALTER TABLE public.call_requests 
ADD COLUMN city TEXT,
ADD COLUMN state TEXT;