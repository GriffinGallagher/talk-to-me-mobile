import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Video, VideoOff, Mic, MicOff, PhoneOff, Loader2, AlertCircle } from "lucide-react";

type CallState = "initializing" | "fetching_room" | "joining" | "waiting_for_partner" | "active" | "error";

const VideoCall = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const callFrameRef = useRef<HTMLDivElement>(null);
  const dailyRef = useRef<any>(null);
  const joinAttemptedRef = useRef(false);
  const joinNotifiedRef = useRef(false);
  const activatedRef = useRef(false);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [callState, setCallState] = useState<CallState>("initializing");
  const [videoCallId, setVideoCallId] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>("Guest");

  const callRequestId = searchParams.get("requestId");
  const queueType = searchParams.get("queue") || "local";
  const returnRoute = `/${queueType}-queue`;

  const handleLeaveCall = useCallback(async () => {
    if (dailyRef.current) {
      try {
        await dailyRef.current.leave();
        dailyRef.current.destroy();
      } catch (e) {
        console.error("Error leaving call:", e);
      }
    }

    // Mark the call request as cancelled
    if (callRequestId) {
      await supabase
        .from("call_requests")
        .update({ 
          status: "cancelled",
          inviter_ready: false,
          invitee_ready: false
        })
        .eq("id", callRequestId);
    }

    toast({
      title: "Call ended",
      description: "You have left the video call.",
    });

    navigate(returnRoute);
  }, [callRequestId, navigate, returnRoute, toast]);

  // Notify backend that we have joined the Daily room
  const notifyJoined = useCallback(async (vcId: string) => {
    if (joinNotifiedRef.current) return;
    joinNotifiedRef.current = true;

    console.log("Notifying backend that user joined:", vcId);
    try {
      const { data, error } = await supabase.functions.invoke("join-video-call", {
        body: { videoCallId: vcId },
      });

      if (error) {
        console.error("Failed to notify join:", error);
      } else {
        console.log("Join notification response:", data);
      }
    } catch (err) {
      console.error("Error notifying join:", err);
    }
  }, []);

  const tryActivateCallFromParticipants = useCallback(async () => {
    if (!videoCallId) return;
    if (!dailyRef.current) return;
    if (activatedRef.current) return;

    const participants = dailyRef.current.participants?.() ?? {};
    const count = Object.values(participants).length;
    // Daily includes local participant, so 2 means both users are present.
    if (count !== 2) return;

    activatedRef.current = true;
    console.log("Both participants detected in Daily (count=2) - activating video call in DB");

    // Make DB the source of truth: set status=active once we observe 2 participants.
    // Use an idempotent update (only if not already active) to prevent repeated writes.
    const { data: current, error: readErr } = await supabase
      .from("video_calls")
      .select("status")
      .eq("id", videoCallId)
      .maybeSingle();

    if (readErr) {
      console.error("Failed to read video call status:", readErr);
      activatedRef.current = false;
      return;
    }

    if (current?.status === "active") {
      console.log("Video call already active");
      return;
    }

    const { error: updateErr } = await supabase
      .from("video_calls")
      .update({ status: "active" })
      .eq("id", videoCallId)
      .neq("status", "active");

    if (updateErr) {
      console.error("Failed to activate video call:", updateErr);
      activatedRef.current = false;
    }
  }, [videoCallId]);

  // Subscribe to video_calls status changes
  useEffect(() => {
    if (!videoCallId) return;

    console.log("Subscribing to video_calls changes for:", videoCallId);

    // Fetch current status first (covers the case where it became active before we subscribed)
    (async () => {
      const { data, error } = await supabase
        .from("video_calls")
        .select("status")
        .eq("id", videoCallId)
        .maybeSingle();
      if (error) {
        console.error("Failed to fetch video call status:", error);
        return;
      }
      if (data?.status === "active") {
        setCallState("active");
        setLoading(false);
      }
    })();

    const channel = supabase
      .channel(`video_call_${videoCallId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "video_calls",
          filter: `id=eq.${videoCallId}`,
        },
        (payload) => {
          console.log("Video call update:", payload.new);
          const newStatus = (payload.new as any).status;
          if (newStatus === "active") {
            console.log("Call is now active!");
            setCallState("active");
            setLoading(false);
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [videoCallId]);

  useEffect(() => {
    if (callState === "active") {
      console.log("Video UI mounted: callState is active");
    }
  }, [callState]);

  // Partner join timeout - if the call doesn't go active in 45 seconds, end it
  useEffect(() => {
    if (callState !== "waiting_for_partner") return;

    const timeout = setTimeout(() => {
      if (callState === "waiting_for_partner") {
        toast({
          title: "Partner didn't join",
          description: "The other person didn't join the call in time.",
          variant: "destructive",
        });
        handleLeaveCall();
      }
    }, 45000);

    return () => clearTimeout(timeout);
  }, [callState, handleLeaveCall, toast]);

  // Initialize call - fetch room from backend
  useEffect(() => {
    const initializeCall = async () => {
      if (!callRequestId || !user) {
        if (!callRequestId) setError("No call request specified");
        setLoading(false);
        return;
      }

      try {
        setCallState("initializing");
        console.log("Initializing call for request:", callRequestId);

        // Fetch the call request to verify state
        const { data: callRequest, error: fetchError } = await supabase
          .from("call_requests")
          .select("*")
          .eq("id", callRequestId)
          .single();

        if (fetchError || !callRequest) {
          throw new Error("Call request not found");
        }

        console.log("Call request state:", {
          status: callRequest.status,
          inviter_ready: callRequest.inviter_ready,
          invitee_ready: callRequest.invitee_ready,
          room_created: callRequest.room_created,
        });

        // Check request status
        if (callRequest.status === "cancelled" || callRequest.status === "ignored") {
          throw new Error("Call was cancelled");
        }

        if (callRequest.status !== "accepted") {
          throw new Error("Call request not accepted yet");
        }

        // Verify both users are ready
        if (!callRequest.inviter_ready || !callRequest.invitee_ready) {
          throw new Error("Both users must be ready to join the call");
        }

        // Verify current user is a participant
        if (callRequest.from_user_id !== user.id && callRequest.to_user_id !== user.id) {
          throw new Error("You are not a participant in this call");
        }

        setCallState("fetching_room");

        // Fetch user's display name from profile
        const { data: profileData } = await supabase
          .from("profiles")
          .select("first_name")
          .eq("user_id", user.id)
          .maybeSingle();
        
        const displayName = profileData?.first_name || "Guest";
        setUserDisplayName(displayName);
        console.log("Using display name:", displayName);

        // Get or create the Daily room
        const { data, error: roomError } = await supabase.functions.invoke("create-daily-room", {
          body: {
            callRequestId: callRequestId,
            participant1: callRequest.from_user_id,
            participant2: callRequest.to_user_id,
            queueType: queueType,
          },
        });

        if (roomError || !data?.roomUrl) {
          console.error("Room creation error:", roomError);
          throw new Error("Failed to create video room");
        }

        console.log("Got room URL:", data.roomUrl, "videoCallId:", data.videoCallId);
        setVideoCallId(data.videoCallId);

        // IMPORTANT: treat reaching the VideoCall page as an explicit "arrived" signal.
        // This keeps the WaitingRoom + Countdown flow as the gate, while activation remains DB-driven.
        // Non-blocking and idempotent due to joinNotifiedRef.
        if (data.videoCallId) {
          void notifyJoined(data.videoCallId);
        }

        // Mark room as created
        await supabase
          .from("call_requests")
          .update({ room_created: true })
          .eq("id", callRequestId);

        setCallState("joining");

        // Load Daily.co script dynamically
        if (!window.Daily) {
          const script = document.createElement("script");
          script.src = "https://unpkg.com/@daily-co/daily-js";
          script.async = true;
          await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }

        // Wait for Daily to be available
        await new Promise<void>((resolve) => {
          const checkDaily = () => {
            if (window.Daily) {
              resolve();
            } else {
              setTimeout(checkDaily, 100);
            }
          };
          checkDaily();
        });

        // Create the call frame - only do this once
        if (callFrameRef.current && window.Daily && !joinAttemptedRef.current) {
          joinAttemptedRef.current = true;
          
          const callFrame = window.Daily.createFrame(callFrameRef.current, {
            iframeStyle: {
              width: "100%",
              height: "100%",
              border: "0",
              borderRadius: "12px",
            },
            showLeaveButton: false,
            showFullscreenButton: true,
            // Skip the pre-join lobby UI - auto join immediately
            startVideoOff: false,
            startAudioOff: false,
          });

          dailyRef.current = callFrame;

          // When WE successfully join the Daily room, notify backend
          callFrame.on("joined-meeting", async () => {
            console.log("We joined the Daily meeting");
            
            // Notify backend that we joined
            if (data.videoCallId) {
              notifyJoined(data.videoCallId);
            }

            // Check if the call is already active in the DB before setting to waiting_for_partner
            const { data: currentCall } = await supabase
              .from("video_calls")
              .select("status")
              .eq("id", data.videoCallId)
              .maybeSingle();
            
            if (currentCall?.status === "active") {
              console.log("Call already active - showing video UI immediately");
              setCallState("active");
              setLoading(false);
            } else {
              // Only show "waiting for partner" if not already active
              setCallState((prev) => prev === "active" ? "active" : "waiting_for_partner");
            }

            // If the other participant is already in the room, activate immediately.
            void tryActivateCallFromParticipants();
          });

          // Track when remote participants join (for logging)
          callFrame.on("participant-joined", (event: any) => {
            console.log("Participant joined:", event);
            void tryActivateCallFromParticipants();
          });

          callFrame.on("participant-left", (event: any) => {
            console.log("Participant left:", event);
            // If someone leaves before activation, allow re-activation attempt later.
            activatedRef.current = false;
            if (event.participant && !event.participant.local) {
              toast({
                title: "Partner left",
                description: "The other person has left the call.",
              });
              handleLeaveCall();
            }
          });

          callFrame.on("left-meeting", () => {
            handleLeaveCall();
          });

          callFrame.on("error", (e: any) => {
            console.error("Daily error:", e);
            setError("There was an issue with the video call.");
            setCallState("error");
          });

          // Join the call with pre-filled display name (no lobby/prejoin UI)
          console.log("Joining Daily room:", data.roomUrl, "as", displayName);
          // Do NOT await: Daily will emit `joined-meeting` when join is complete.
          callFrame.join({ 
            url: data.roomUrl,
            userName: displayName,
          });
        }
      } catch (err: any) {
        console.error("Initialize call error:", err);
        setError(err.message || "Failed to initialize call");
        setCallState("error");
        setLoading(false);
      }
    };

    initializeCall();

    return () => {
      if (dailyRef.current) {
        dailyRef.current.destroy();
      }
    };
  }, [callRequestId, user, queueType, handleLeaveCall, toast, notifyJoined, tryActivateCallFromParticipants]);

  const toggleVideo = () => {
    if (dailyRef.current) {
      dailyRef.current.setLocalVideo(!isVideoOn);
      setIsVideoOn(!isVideoOn);
    }
  };

  const toggleAudio = () => {
    if (dailyRef.current) {
      dailyRef.current.setLocalAudio(!isAudioOn);
      setIsAudioOn(!isAudioOn);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">Unable to Join Call</h1>
          <p className="text-muted-foreground mb-6">{error}</p>
          <Button onClick={() => navigate(returnRoute)}>
            Return to Queue
          </Button>
        </div>
      </div>
    );
  }

  const getLoadingMessage = () => {
    switch (callState) {
      case "initializing":
        return "Preparing call...";
      case "fetching_room":
        return "Creating video room...";
      case "joining":
        return "Joining video call...";
      case "waiting_for_partner":
        return "Waiting for partner to join...";
      default:
        return "Connecting...";
    }
  };

  const showSpinner = callState !== "active" && callState !== "error";
  const showVideo = callState === "active";

  return (
    <div className="fixed inset-0 bg-black">
      {/* Full-screen Video Container */}
      <div className="absolute inset-0">
        {showSpinner && (
          <div className="absolute inset-0 flex items-center justify-center bg-background z-20">
            <div className="text-center">
              <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">{getLoadingMessage()}</p>
            </div>
          </div>
        )}
        
        {/* Daily iframe - fills entire screen */}
        <div
          ref={callFrameRef}
          className={`absolute inset-0 transition-opacity duration-300 ${showVideo ? "opacity-100" : "opacity-0 pointer-events-none"}`}
          style={{
            width: "100%",
            height: "100%",
          }}
        />
      </div>

      {/* Floating Controls Overlay - positioned at bottom */}
      {showVideo && (
        <div className="absolute bottom-0 left-0 right-0 z-30 pointer-events-none">
          {/* Gradient fade for better visibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          
          {/* Controls container with safe area */}
          <div className="relative px-6 pb-8 pt-12 pointer-events-auto">
            <div className="flex items-center justify-center gap-5">
              {/* Video toggle */}
              <Button
                variant="ghost"
                size="lg"
                className={`rounded-full w-14 h-14 backdrop-blur-md transition-all ${
                  isVideoOn 
                    ? "bg-white/20 hover:bg-white/30 text-white" 
                    : "bg-red-500/90 hover:bg-red-600 text-white"
                }`}
                onClick={toggleVideo}
              >
                {isVideoOn ? (
                  <Video className="w-6 h-6" />
                ) : (
                  <VideoOff className="w-6 h-6" />
                )}
              </Button>

              {/* Audio toggle */}
              <Button
                variant="ghost"
                size="lg"
                className={`rounded-full w-14 h-14 backdrop-blur-md transition-all ${
                  isAudioOn 
                    ? "bg-white/20 hover:bg-white/30 text-white" 
                    : "bg-red-500/90 hover:bg-red-600 text-white"
                }`}
                onClick={toggleAudio}
              >
                {isAudioOn ? (
                  <Mic className="w-6 h-6" />
                ) : (
                  <MicOff className="w-6 h-6" />
                )}
              </Button>

              {/* End call button - larger and red */}
              <Button
                variant="ghost"
                size="lg"
                className="rounded-full w-16 h-16 bg-red-500 hover:bg-red-600 text-white"
                onClick={handleLeaveCall}
              >
                <PhoneOff className="w-7 h-7" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Extend Window interface for Daily
declare global {
  interface Window {
    Daily: any;
  }
}

export default VideoCall;
