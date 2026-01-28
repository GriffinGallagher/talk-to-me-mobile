-- Clear all auth users (using TRUNCATE CASCADE to handle constraints)
DELETE FROM auth.users;