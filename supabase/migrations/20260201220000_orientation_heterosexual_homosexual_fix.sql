-- Fix profiles that still have heterosexual/homosexual (RLS orientation_match expects straight/gay)
-- This handles users created after 20260201120000 who got old values from the frontend.
UPDATE public.profiles
SET sexual_orientation = 'straight'
WHERE sexual_orientation = 'heterosexual';

UPDATE public.profiles
SET sexual_orientation = 'gay'
WHERE sexual_orientation = 'homosexual';
