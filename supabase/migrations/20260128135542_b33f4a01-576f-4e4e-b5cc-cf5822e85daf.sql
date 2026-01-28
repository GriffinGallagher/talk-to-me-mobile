-- Drop the constraint first, then the index
ALTER TABLE call_requests DROP CONSTRAINT IF EXISTS call_requests_from_user_id_to_user_id_status_key;

-- Clean up all stale accepted/pending requests to start fresh
DELETE FROM call_requests WHERE status IN ('accepted', 'pending');

-- Add a simpler constraint: only one PENDING request between two users at a time
-- This allows multiple accepted/cancelled/ignored requests (historical) but only one active pending
CREATE UNIQUE INDEX IF NOT EXISTS call_requests_unique_pending ON call_requests (from_user_id, to_user_id) WHERE status = 'pending';