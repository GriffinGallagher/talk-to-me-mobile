-- Create call_requests table
CREATE TABLE public.call_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  from_user_id UUID NOT NULL,
  to_user_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'ignored', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(from_user_id, to_user_id, status)
);

-- Enable RLS
ALTER TABLE public.call_requests ENABLE ROW LEVEL SECURITY;

-- Users can view requests they sent or received
CREATE POLICY "Users can view their own requests"
ON public.call_requests
FOR SELECT
USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

-- Users can create requests where they are the sender
CREATE POLICY "Users can create requests"
ON public.call_requests
FOR INSERT
WITH CHECK (auth.uid() = from_user_id);

-- Users can update requests they received (to accept/ignore) or sent (to cancel)
CREATE POLICY "Users can update relevant requests"
ON public.call_requests
FOR UPDATE
USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

-- Users can delete requests they sent
CREATE POLICY "Users can delete their sent requests"
ON public.call_requests
FOR DELETE
USING (auth.uid() = from_user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_call_requests_updated_at
BEFORE UPDATE ON public.call_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for call_requests
ALTER PUBLICATION supabase_realtime ADD TABLE public.call_requests;