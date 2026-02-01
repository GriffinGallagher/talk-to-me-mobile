import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface CallRequest {
  id: string;
  from_user_id: string;
  to_user_id: string;
  status: string;
  queue_type: string;
  city: string | null;
  state: string | null;
  inviter_ready: boolean | null;
  invitee_ready: boolean | null;
  created_at: string;
  updated_at: string;
}

interface RequestWithProfile extends CallRequest {
  profile?: {
    first_name: string;
    age: number;
    city: string | null;
    state: string | null;
    gender: string | null;
  };
  accepter_photo_url?: string | null;
}

interface UseCallRequestsOptions {
  queueType: "local" | "national" | "university";
  city?: string | null;
  state?: string | null;
  universityId?: string | null;
}

export function useCallRequests(userId: string | null, options?: UseCallRequestsOptions) {
  const [incomingRequests, setIncomingRequests] = useState<RequestWithProfile[]>([]);
  const [outgoingRequest, setOutgoingRequest] = useState<CallRequest | null>(null);
  const [acceptedOutgoingRequest, setAcceptedOutgoingRequest] = useState<RequestWithProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [previousRequestCount, setPreviousRequestCount] = useState(-1);
  const [newestRequest, setNewestRequest] = useState<RequestWithProfile | null>(null);
  const { toast } = useToast();

  const queueType = options?.queueType || "local";
  const city = options?.city;
  const state = options?.state;
  const universityId = options?.universityId;

  // Track when incoming requests change to detect new ones
  const updatePreviousCount = useCallback(() => {
    setPreviousRequestCount(incomingRequests.length);
    setNewestRequest(null); // Clear newest request when viewed
  }, [incomingRequests.length]);

  // Fetch incoming pending requests filtered by queue type and location
  const fetchIncomingRequests = async () => {
    if (!userId) return;

    let query = supabase
      .from("call_requests")
      .select("*")
      .eq("to_user_id", userId)
      .eq("status", "pending")
      .eq("queue_type", queueType)
      .order("created_at", { ascending: false });

    // For local queue, also filter by city and state
    if (queueType === "local" && city && state) {
      query = query.eq("city", city).eq("state", state);
    }
    // For university queue, filter by university_id
    if (queueType === "university" && universityId) {
      query = query.eq("university_id", universityId);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error fetching incoming requests:", error);
      return;
    }

    // Fetch profile info for each request
    const requestsWithProfiles: RequestWithProfile[] = [];
    for (const request of data || []) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, age, city, state, gender")
        .eq("user_id", request.from_user_id)
        .maybeSingle();

      requestsWithProfiles.push({
        ...request,
        profile: profile || undefined,
      });
    }

    // Check if there are new requests compared to current state
    setIncomingRequests((prevRequests) => {
      if (requestsWithProfiles.length > prevRequests.length && prevRequests.length > 0) {
        // Find the newest request (first one since sorted by created_at desc)
        const newest = requestsWithProfiles[0];
        if (newest && !prevRequests.find(r => r.id === newest.id)) {
          setNewestRequest(newest);
        }
      }
      return requestsWithProfiles;
    });
  };

  // Fetch outgoing request (pending) - filtered by queue type
  const fetchOutgoingRequest = async () => {
    if (!userId) return;

    let query = supabase
      .from("call_requests")
      .select("*")
      .eq("from_user_id", userId)
      .eq("status", "pending")
      .eq("queue_type", queueType)
      .order("created_at", { ascending: false })
      .limit(1);

    if (queueType === "local" && city && state) {
      query = query.eq("city", city).eq("state", state);
    }
    if (queueType === "university" && universityId) {
      query = query.eq("university_id", universityId);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      console.error("Error fetching outgoing request:", error);
      return;
    }

    setOutgoingRequest(data);
  };

  // Fetch accepted outgoing request - someone accepted our request, waiting for us to "Join Call"
  const fetchAcceptedOutgoingRequest = async () => {
    if (!userId) return;

    let query = supabase
      .from("call_requests")
      .select("*")
      .eq("from_user_id", userId)
      .eq("status", "accepted")
      .eq("inviter_ready", false)
      .eq("queue_type", queueType)
      .order("created_at", { ascending: false })
      .limit(1);

    if (queueType === "university" && universityId) {
      query = query.eq("university_id", universityId);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      console.error("Error fetching accepted outgoing request:", error);
      return;
    }

    if (!data) {
      setAcceptedOutgoingRequest(null);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("first_name, age, city, state, gender")
      .eq("user_id", data.to_user_id)
      .maybeSingle();

    let accepter_photo_url: string | null = null;
    const { data: photos } = await supabase
      .from("profile_photos")
      .select("storage_path")
      .eq("user_id", data.to_user_id)
      .order("display_order", { ascending: true })
      .limit(1);
    if (photos && photos.length > 0) {
      const { data: urlData } = supabase.storage.from("profile-photos").getPublicUrl(photos[0].storage_path);
      accepter_photo_url = urlData?.publicUrl ?? null;
    }

    setAcceptedOutgoingRequest({
      ...data,
      profile: profile || undefined,
      accepter_photo_url,
    });
  };

  // Send a call request
  const sendRequest = async (toUserId: string, requestCity?: string, requestState?: string) => {
    if (!userId) return false;

    setLoading(true);
    try {
      // Pre-check: Verify the target user is not blocked (either direction)
      const { data: blockExists } = await supabase
        .from("blocks")
        .select("id")
        .or(`and(blocker_id.eq.${userId},blocked_user_id.eq.${toUserId}),and(blocker_id.eq.${toUserId},blocked_user_id.eq.${userId})`)
        .maybeSingle();

      if (blockExists) {
        toast({
          title: "Cannot send request",
          description: "This user is not available.",
          variant: "destructive",
        });
        return false;
      }

      const { error } = await supabase
        .from("call_requests")
        .insert({
          from_user_id: userId,
          to_user_id: toUserId,
          status: "pending",
          queue_type: queueType,
          city: queueType === "local" ? (requestCity || city) : null,
          state: queueType === "local" ? (requestState || state) : null,
          university_id: queueType === "university" ? universityId : null,
        });

      if (error) {
        if (error.code === "23505") {
          toast({
            title: "Request already sent",
            description: "You already have a pending request to this user.",
            variant: "destructive",
          });
        } else {
          throw error;
        }
        return false;
      }

      await fetchOutgoingRequest();
      return true;
    } catch (error: any) {
      console.error("Error sending request:", error);
      toast({
        title: "Error",
        description: "Failed to send request.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Accept a request - invitee is ready; inviter will join later via "Join Call"
  const acceptRequest = async (requestId: string) => {
    console.log("useCallRequests: Accepting request", requestId);
    setLoading(true);
    try {
      const { error } = await supabase
        .from("call_requests")
        .update({ 
          status: "accepted",
          invitee_ready: true,
          inviter_ready: false,
          room_created: false
        })
        .eq("id", requestId);

      if (error) {
        console.error("useCallRequests: Update failed", error);
        throw error;
      }

      console.log("useCallRequests: Request accepted, invitee ready, waiting for inviter");
      await fetchIncomingRequests();
      return true;
    } catch (error: any) {
      console.error("Error accepting request:", error);
      toast({
        title: "Error",
        description: "Failed to accept request.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Ignore a request
  const ignoreRequest = async (requestId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("call_requests")
        .update({ status: "ignored" })
        .eq("id", requestId);

      if (error) throw error;

      await fetchIncomingRequests();
      return true;
    } catch (error: any) {
      console.error("Error ignoring request:", error);
      toast({
        title: "Error",
        description: "Failed to ignore request.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Cancel outgoing request (inviter cancels their pending request)
  const cancelRequest = async () => {
    if (!outgoingRequest) return false;

    setLoading(true);
    try {
      const { error } = await supabase
        .from("call_requests")
        .update({ status: "cancelled" })
        .eq("id", outgoingRequest.id);

      if (error) throw error;

      setOutgoingRequest(null);
      return true;
    } catch (error: any) {
      console.error("Error cancelling request:", error);
      toast({
        title: "Error",
        description: "Failed to cancel request.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Cancel a specific request by ID (invitee cancels after accepting, or inviter cancels accepted)
  const cancelRequestById = async (requestId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("call_requests")
        .update({ status: "cancelled", inviter_ready: false, invitee_ready: false })
        .eq("id", requestId);

      if (error) throw error;

      setAcceptedOutgoingRequest(null);
      await fetchOutgoingRequest();
      await fetchAcceptedOutgoingRequest();
      return true;
    } catch (error: any) {
      console.error("Error cancelling request:", error);
      toast({
        title: "Error",
        description: "Failed to cancel request.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Cancel our outgoing requests when we go offline from the queue (removes from others' inboxes).
  // Only cancel requests we SENT (from_user_id = userId). Do NOT cancel requests we accepted
  // (to_user_id = userId) — we may be navigating to the waiting room to wait for the inviter.
  const cancelOutgoingRequestsOnLeave = async () => {
    if (!userId) return;

    try {
      // Cancel our pending outgoing requests
      await supabase
        .from("call_requests")
        .update({
          status: "cancelled",
          inviter_ready: false,
          invitee_ready: false,
        })
        .eq("from_user_id", userId)
        .eq("status", "pending");

      // Cancel our accepted outgoing requests where we haven't joined yet
      await supabase
        .from("call_requests")
        .update({
          status: "cancelled",
          inviter_ready: false,
          invitee_ready: false,
        })
        .eq("from_user_id", userId)
        .eq("status", "accepted")
        .or("inviter_ready.eq.false,inviter_ready.is.null");

      setOutgoingRequest(null);
      setAcceptedOutgoingRequest(null);
    } catch (error) {
      console.error("Error cancelling outgoing requests on leave:", error);
    }
  };

  // Inviter marks ready and proceeds to call - called when user clicks "Join Call"
  const joinAcceptedCall = async (requestId: string) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("call_requests")
        .update({ inviter_ready: true })
        .eq("id", requestId);

      if (error) throw error;

      setAcceptedOutgoingRequest(null);
      return true;
    } catch (error: any) {
      console.error("Error joining call:", error);
      toast({
        title: "Error",
        description: "Failed to join call.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Subscribe to realtime changes
  useEffect(() => {
    if (!userId) return;

    fetchIncomingRequests();
    fetchOutgoingRequest();
    fetchAcceptedOutgoingRequest();

    const channel = supabase
      .channel(`call_requests_${queueType}_${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "call_requests",
          filter: `to_user_id=eq.${userId}`,
        },
        () => {
          fetchIncomingRequests();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "call_requests",
          filter: `from_user_id=eq.${userId}`,
        },
        () => {
          fetchOutgoingRequest();
          fetchAcceptedOutgoingRequest();
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [userId, queueType, city, state, universityId]);

  // Refetch accepted/outgoing when window gains focus so inviter reliably sees "X accepted" banner
  useEffect(() => {
    if (!userId) return;
    const onFocus = () => {
      fetchOutgoingRequest();
      fetchAcceptedOutgoingRequest();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [userId, queueType, city, state, universityId]);

  return {
    incomingRequests,
    outgoingRequest,
    acceptedOutgoingRequest,
    loading,
    previousRequestCount,
    newestRequest,
    updatePreviousCount,
    sendRequest,
    acceptRequest,
    ignoreRequest,
    cancelRequest,
    cancelRequestById,
    cancelOutgoingRequestsOnLeave,
    joinAcceptedCall,
    refetch: () => {
      fetchIncomingRequests();
      fetchOutgoingRequest();
      fetchAcceptedOutgoingRequest();
    },
  };
}
