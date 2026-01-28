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
}

interface UseCallRequestsOptions {
  queueType: "local" | "national";
  city?: string | null;
  state?: string | null;
}

export function useCallRequests(userId: string | null, options?: UseCallRequestsOptions) {
  const [incomingRequests, setIncomingRequests] = useState<RequestWithProfile[]>([]);
  const [outgoingRequest, setOutgoingRequest] = useState<CallRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [previousRequestCount, setPreviousRequestCount] = useState(-1);
  const [newestRequest, setNewestRequest] = useState<RequestWithProfile | null>(null);
  const { toast } = useToast();

  const queueType = options?.queueType || "local";
  const city = options?.city;
  const state = options?.state;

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

  // Fetch outgoing request (pending or recently accepted)
  // We need to include "accepted" status so WaitingRoom can detect when
  // the invitee accepts and navigate the inviter to the countdown page
  const fetchOutgoingRequest = async () => {
    if (!userId) return;

    const { data, error } = await supabase
      .from("call_requests")
      .select("*")
      .eq("from_user_id", userId)
      .in("status", ["pending", "accepted"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Error fetching outgoing request:", error);
      return;
    }

    setOutgoingRequest(data);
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

  // Accept a request - set both users ready immediately
  const acceptRequest = async (requestId: string) => {
    console.log("useCallRequests: Accepting request", requestId);
    setLoading(true);
    try {
      const { error } = await supabase
        .from("call_requests")
        .update({ 
          status: "accepted",
          // Acceptance should bring BOTH users into the call sequence immediately.
          // Countdown/VideoCall still uses DB as source of truth; this avoids the invitee
          // getting stuck waiting for the inviter to mark ready.
          inviter_ready: true,
          invitee_ready: true,
          room_created: false
        })
        .eq("id", requestId);

      if (error) {
        console.error("useCallRequests: Update failed", error);
        throw error;
      }

      console.log("useCallRequests: Request accepted successfully, both users marked ready");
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

  // Cancel outgoing request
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

  // Subscribe to realtime changes
  useEffect(() => {
    if (!userId) return;

    fetchIncomingRequests();
    fetchOutgoingRequest();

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
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [userId, queueType, city, state]);

  return {
    incomingRequests,
    outgoingRequest,
    loading,
    previousRequestCount,
    newestRequest,
    updatePreviousCount,
    sendRequest,
    acceptRequest,
    ignoreRequest,
    cancelRequest,
    refetch: () => {
      fetchIncomingRequests();
      fetchOutgoingRequest();
    },
  };
}
