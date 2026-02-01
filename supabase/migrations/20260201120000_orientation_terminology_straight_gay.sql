-- Migrate sexual_orientation terminology: heterosexual -> straight, homosexual -> gay
UPDATE public.profiles
SET sexual_orientation = 'straight'
WHERE sexual_orientation = 'heterosexual';

UPDATE public.profiles
SET sexual_orientation = 'gay'
WHERE sexual_orientation = 'homosexual';
