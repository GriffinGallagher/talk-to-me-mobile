-- Add AI face verification fields to profiles
-- Users can verify their face matches their profile photo via camera + AI comparison

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS face_verified BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS face_verified_at TIMESTAMP WITH TIME ZONE;

COMMENT ON COLUMN public.profiles.face_verified IS 'True when user has passed AI face verification (selfie matches profile photo)';
COMMENT ON COLUMN public.profiles.face_verified_at IS 'When face verification was completed';
