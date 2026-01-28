-- Track explicit join + activation state for video calls
ALTER TABLE public.video_calls
ADD COLUMN IF NOT EXISTS participant_1_joined boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS participant_2_joined boolean NOT NULL DEFAULT false;

-- Default new calls to 'joining' until both participants have explicitly joined
ALTER TABLE public.video_calls
ALTER COLUMN status SET DEFAULT 'joining';

-- Backfill existing rows to preserve current behavior
UPDATE public.video_calls
SET status = 'active'
WHERE status IS NULL OR status = '';
