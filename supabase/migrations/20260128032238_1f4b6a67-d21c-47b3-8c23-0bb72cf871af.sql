-- Add ready tracking columns to call_requests for synchronization
ALTER TABLE public.call_requests 
ADD COLUMN IF NOT EXISTS inviter_ready boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS invitee_ready boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS room_created boolean DEFAULT false;

-- Create index for faster queries on accepted requests
CREATE INDEX IF NOT EXISTS idx_call_requests_status_accepted 
ON public.call_requests(status) WHERE status = 'accepted';