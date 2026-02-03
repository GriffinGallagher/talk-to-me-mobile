import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { useAuth } from "@/hooks/useAuth";
import { 
  Mic, MicOff, PhoneOff, Loader2, AlertCircle,
  Heart, Flag, Clock
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type CallState = "initializing" | "fetching_room" | "joining" | "waiting_for_partner" | "active" | "ended" | "error";

const CALL_DURATION_SECONDS = 60;

const VideoCall = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const dailyRef = useRef<any>(null);
  const joinAttemptedRef = useRef(false);
  const joinNotifiedRef = useRef(false);
  const activatedRef = useRef(false);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const callEndedRef = useRef(false);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [callState, setCallState] = useState<CallState>("initializing");
  const [videoCallId, setVideoCallId] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>("Guest");
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [partnerDisplayName, setPartnerDisplayName] = useState<string>("");
  const [isInviter, setIsInviter] = useState(false);
  
  // Timer state - synced from database
  const [timeRemaining, setTimeRemaining] = useState(CALL_DURATION_SECONDS);
  const [callStartedAt, setCallStartedAt] = useState<string | null>(null);
  const [callDurationSeconds, setCallDurationSeconds] = useState(CALL_DURATION_SECONDS);
  
  // Action states
  const [hasLiked, setHasLiked] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);

  const callRequestId = searchParams.get("requestId");
  const queueType = searchParams.get("queue") || "local";
  const returnRoute = `/${queueType}-queue`;

  // Calculate remaining time from authoritative start time
  const calculateRemainingTime = useCallback((startedAt: string, duration: number): number => {
    const startTime = new Date(startedAt).getTime();
    const now = Date.now();
    const elapsed = Math.floor((now - startTime) / 1000);
    return Math.max(0, duration - elapsed);
  }, []);

  // Handle Like action
  const handleLike = useCallback(async () => {
    if (!user || !partnerId || !videoCallId || hasLiked) return;
    
    try {
      const { error } = await supabase.from("likes").insert({
        from_user_id: user.id,
        to_user_id: partnerId,
        video_call_id: videoCallId,
        action_type: "like",
      });
      
      if (error && error.code !== "23505") {
        throw error;
      }
      
      setHasLiked(true);
      toast({
        title: "Liked!",
        description: "They'll see your like in their Likes tab.",
      });
    } catch (err) {
      console.error("Error liking:", err);
      toast({
        title: "Error",
        description: "Failed to send like.",
        variant: "destructive",
      });
    }
  }, [user, partnerId, videoCallId, hasLiked, toast]);

  // Handle Report action – report, block, then end the call for both participants
  const handleReport = useCallback(async () => {
    if (!user || !partnerId || !videoCallId) return;

    try {
      const { error } = await supabase.from("reports").insert({
        reporter_id: user.id,
        reported_user_id: partnerId,
        video_call_id: videoCallId,
        reason: "Reported during video call",
      });

      if (error) throw error;

      const { error: blockError } = await supabase.from("blocks").insert({
        blocker_id: user.id,
        blocked_user_id: partnerId,
      });

      if (blockError) throw blockError;

      toast({
        title: "User Reported",
        description: "Thank you for your report. We'll review it.",
      });

      setShowReportDialog(false);

      // End the video call so both participants are disconnected
      callEndedRef.current = true;
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }

      await supabase
        .from("video_calls")
        .update({ status: "ended", ended_at: new Date().toISOString() })
        .eq("id", videoCallId);

      if (dailyRef.current) {
        try {
          await dailyRef.current.leave();
          dailyRef.current.destroy();
        } catch (e) {
          console.error("Error leaving call:", e);
        }
      }

      navigate(returnRoute);
    } catch (err) {
      console.error("Error reporting:", err);
      toast({
        title: "Error",
        description: "Failed to submit report.",
        variant: "destructive",
      });
    }
  }, [user, partnerId, videoCallId, toast, navigate, returnRoute]);

  // End the call - update database
  const endCall = useCallback(async () => {
    if (callEndedRef.current) return;
    callEndedRef.current = true;

    console.log("Ending call - isInviter:", isInviter);

    // Clear the timer interval
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    // Only the inviter updates the database to end the call
    if (isInviter) {
      console.log("Inviter ending call - updating database");
      
      if (videoCallId) {
        await supabase
          .from("video_calls")
          .update({ status: "ended", ended_at: new Date().toISOString() })
          .eq("id", videoCallId);
      }

      // Do not reset inviter_ready/invitee_ready so the "Join call?" banner
      // does not reappear after the call ends (banner only shows when inviter_ready is false).
    }
  }, [isInviter, videoCallId, callRequestId]);

  const handleLeaveCall = useCallback(async () => {
    if (dailyRef.current) {
      try {
        await dailyRef.current.leave();
        dailyRef.current.destroy();
      } catch (e) {
        console.error("Error leaving call:", e);
      }
    }

    await endCall();
    navigate(returnRoute);
  }, [endCall, navigate, returnRoute]);

  // Auto-end call when timer reaches 0 - only inviter triggers this
  const handleTimerEnd = useCallback(async () => {
    if (callEndedRef.current) return;
    
    console.log("Timer ended - isInviter:", isInviter);
    setCallState("ended");

    // Only inviter triggers the actual call end
    if (isInviter) {
      await endCall();
    }

    // Small delay before leaving to show the toast
    setTimeout(() => {
      if (dailyRef.current) {
        try {
          dailyRef.current.leave();
          dailyRef.current.destroy();
        } catch (e) {
          console.error("Error leaving call:", e);
        }
      }
      navigate(returnRoute);
    }, 2000);
  }, [isInviter, endCall, toast, navigate, returnRoute]);

  // Timer effect - calculates remaining time from authoritative start time
  useEffect(() => {
    if (callState !== "active" || !callStartedAt) return;
    
    console.log("Starting synchronized timer from:", callStartedAt);

    // Calculate initial remaining time
    const initialRemaining = calculateRemainingTime(callStartedAt, callDurationSeconds);
    setTimeRemaining(initialRemaining);

    if (initialRemaining <= 0) {
      handleTimerEnd();
      return;
    }

    // Update timer every second based on authoritative start time
    timerIntervalRef.current = setInterval(() => {
      const remaining = calculateRemainingTime(callStartedAt, callDurationSeconds);
      setTimeRemaining(remaining);
      
      if (remaining <= 0) {
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        handleTimerEnd();
      }
    }, 1000);

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [callState, callStartedAt, callDurationSeconds, calculateRemainingTime, handleTimerEnd]);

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
        // If we get call timing info back, use it
        if (data?.callStartedAt) {
          setCallStartedAt(data.callStartedAt);
          setCallDurationSeconds(data.callDurationSeconds || CALL_DURATION_SECONDS);
        }
      }
    } catch (err) {
      console.error("Error notifying join:", err);
    }
  }, []);

  // Attach participant video/audio tracks to our own video elements (no Daily iframe UI)
  const updateParticipantMedia = useCallback(() => {
    const call = dailyRef.current;
    const remoteEl = remoteVideoRef.current;
    const localEl = localVideoRef.current;
    if (!call || (!remoteEl && !localEl)) return;

    const participants = call.participants?.() ?? {};
    const local = participants.local;
    const remote = Object.values(participants).find((p: any) => !p.local) as any;

    const playableOrLoading = (s: string) => s === "playable" || s === "loading";

    if (localEl && local?.tracks?.video) {
      const vt = local.tracks.video;
      const track = vt?.persistentTrack && playableOrLoading(vt?.state) ? vt.persistentTrack : null;
      if (track) {
        const stream = localEl.srcObject as MediaStream | null;
        if (stream?.getVideoTracks?.()?.[0] !== track) {
          const newStream = new MediaStream([track]);
          localEl.srcObject = newStream;
          localEl.muted = true;
        }
      } else if (localEl.srcObject) {
        localEl.srcObject = null;
      }
    }

    if (remoteEl && remote?.tracks) {
      const videoTrack = remote.tracks.video?.persistentTrack && playableOrLoading(remote.tracks.video?.state)
        ? remote.tracks.video.persistentTrack
        : null;
      const audioTrack = remote.tracks.audio?.persistentTrack && playableOrLoading(remote.tracks.audio?.state)
        ? remote.tracks.audio.persistentTrack
        : null;
      const tracks = [videoTrack, audioTrack].filter(Boolean) as MediaStreamTrack[];
      if (tracks.length > 0) {
        const stream = remoteEl.srcObject as MediaStream | null;
        const existing = stream ? [...(stream.getVideoTracks?.() ?? []), ...(stream.getAudioTracks?.() ?? [])] : [];
        const same = existing.length === tracks.length && tracks.every((t) => existing.some((e) => e.id === t.id));
        if (!same) {
          remoteEl.srcObject = new MediaStream(tracks);
          remoteEl.muted = false;
        }
      } else if (remoteEl.srcObject) {
        remoteEl.srcObject = null;
      }
    }
  }, []);

  const tryActivateCallFromParticipants = useCallback(async () => {
    if (!videoCallId) return;
    if (!dailyRef.current) return;
    if (activatedRef.current) return;

    const participants = dailyRef.current.participants?.() ?? {};
    const count = Object.values(participants).length;
    if (count !== 2) return;

    activatedRef.current = true;
    console.log("Both participants detected in Daily (count=2) - activating video call in DB");

    const { data: current, error: readErr } = await supabase
      .from("video_calls")
      .select("status, call_started_at, call_duration_seconds")
      .eq("id", videoCallId)
      .maybeSingle();

    if (readErr) {
      console.error("Failed to read video call status:", readErr);
      activatedRef.current = false;
      return;
    }

    if (current?.status === "active") {
      console.log("Video call already active - syncing timer");
      if (current.call_started_at) {
        setCallStartedAt(current.call_started_at);
        setCallDurationSeconds(current.call_duration_seconds || CALL_DURATION_SECONDS);
      }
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

    (async () => {
      const { data, error } = await supabase
        .from("video_calls")
        .select("status, call_started_at, call_duration_seconds")
        .eq("id", videoCallId)
        .maybeSingle();
      if (error) {
        console.error("Failed to fetch video call status:", error);
        return;
      }
      if (data?.status === "active") {
        setCallState("active");
        setLoading(false);
        if (data.call_started_at) {
          setCallStartedAt(data.call_started_at);
          setCallDurationSeconds(data.call_duration_seconds || CALL_DURATION_SECONDS);
        }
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
          const newData = payload.new as any;
          const newStatus = newData.status;
          
          if (newStatus === "active") {
            console.log("Call is now active!");
            setCallState("active");
            setLoading(false);
            // Sync timer from authoritative source
            if (newData.call_started_at) {
              setCallStartedAt(newData.call_started_at);
              setCallDurationSeconds(newData.call_duration_seconds || CALL_DURATION_SECONDS);
            }
          } else if (newStatus === "ended") {
            // Call ended (by inviter or partner left)
            if (!callEndedRef.current) {
              callEndedRef.current = true;
              toast({
                title: "Call ended",
                description: "The call has ended.",
              });
              // Clear timer
              if (timerIntervalRef.current) {
                clearInterval(timerIntervalRef.current);
                timerIntervalRef.current = null;
              }
              // Leave after a brief delay
              setTimeout(() => {
                if (dailyRef.current) {
                  try {
                    dailyRef.current.leave();
                    dailyRef.current.destroy();
                  } catch (e) {
                    console.error("Error leaving call:", e);
                  }
                }
                navigate(returnRoute);
              }, 1500);
            }
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [videoCallId, toast, navigate, returnRoute]);

  // Listen for likes from call partner during the call – show "X Liked you!" toast
  useEffect(() => {
    if (!user?.id || !partnerId || !videoCallId) return;

    const channel = supabase
      .channel(`likes_during_call_${videoCallId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "likes",
          filter: `to_user_id=eq.${user.id}`,
        },
        (payload) => {
          const newLike = payload.new as { from_user_id: string };
          if (newLike.from_user_id === partnerId) {
            toast({
              title: `${partnerDisplayName || "Someone"} Liked you!`,
            });
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [user?.id, partnerId, videoCallId, partnerDisplayName, toast]);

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

        if (callRequest.status === "cancelled" || callRequest.status === "ignored") {
          throw new Error("Call was cancelled");
        }

        if (callRequest.status !== "accepted") {
          throw new Error("Call request not accepted yet");
        }

        if (!callRequest.inviter_ready || !callRequest.invitee_ready) {
          throw new Error("Both users must be ready to join the call");
        }

        if (callRequest.from_user_id !== user.id && callRequest.to_user_id !== user.id) {
          throw new Error("You are not a participant in this call");
        }

        // Determine if current user is the inviter (authoritative timer)
        const userIsInviter = callRequest.from_user_id === user.id;
        setIsInviter(userIsInviter);
        console.log("User is inviter (authoritative timer):", userIsInviter);

        // Set partner ID for like/report actions
        const partner = callRequest.from_user_id === user.id 
          ? callRequest.to_user_id 
          : callRequest.from_user_id;
        setPartnerId(partner);

        // Fetch partner's name for "X Liked you!" notification
        const { data: partnerProfile } = await supabase
          .from("profiles")
          .select("first_name")
          .eq("user_id", partner)
          .maybeSingle();
        setPartnerDisplayName(partnerProfile?.first_name || "Someone");

        setCallState("fetching_room");

        const { data: profileData } = await supabase
          .from("profiles")
          .select("first_name")
          .eq("user_id", user.id)
          .maybeSingle();
        
        const displayName = profileData?.first_name || "Guest";
        setUserDisplayName(displayName);
        console.log("Using display name:", displayName);

        const { data, error: roomError } = await supabase.functions.invoke("create-daily-room", {
          body: {
            callRequestId: callRequestId,
            participant1: callRequest.from_user_id,
            participant2: callRequest.to_user_id,
            queueType: queueType,
          },
        });

        if (roomError || !data?.roomUrl) {
          let message = roomError?.message || "Failed to create video room";
          if (roomError instanceof FunctionsHttpError && roomError.context) {
            try {
              const body = await roomError.context.json();
              if (body?.error && typeof body.error === "string") {
                message = body.error;
              }
            } catch {
              // keep message from roomError.message
            }
          }
          console.error("Room creation error:", roomError, message);
          throw new Error(message);
        }

        console.log("Got room URL:", data.roomUrl, "videoCallId:", data.videoCallId);
        setVideoCallId(data.videoCallId);

        if (data.videoCallId) {
          void notifyJoined(data.videoCallId);
        }

        await supabase
          .from("call_requests")
          .update({ room_created: true })
          .eq("id", callRequestId);

        setCallState("joining");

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

        if (window.Daily && !joinAttemptedRef.current) {
          joinAttemptedRef.current = true;

          const callObject = window.Daily.createCallObject({
            startVideoOff: false,
            startAudioOff: false,
          });

          dailyRef.current = callObject;

          callObject.on("joined-meeting", async () => {
            console.log("We joined the Daily meeting");
            updateParticipantMedia();

            if (data.videoCallId) {
              notifyJoined(data.videoCallId);
            }

            const { data: currentCall } = await supabase
              .from("video_calls")
              .select("status, call_started_at, call_duration_seconds")
              .eq("id", data.videoCallId)
              .maybeSingle();

            if (currentCall?.status === "active") {
              console.log("Call already active - showing video UI immediately");
              setCallState("active");
              setLoading(false);
              if (currentCall.call_started_at) {
                setCallStartedAt(currentCall.call_started_at);
                setCallDurationSeconds(currentCall.call_duration_seconds || CALL_DURATION_SECONDS);
              }
            } else {
              setCallState((prev) => (prev === "active" ? "active" : "waiting_for_partner"));
            }

            void tryActivateCallFromParticipants();
          });

          callObject.on("participant-joined", () => {
            updateParticipantMedia();
            void tryActivateCallFromParticipants();
          });

          callObject.on("participant-updated", () => {
            updateParticipantMedia();
          });

          callObject.on("track-started", () => {
            updateParticipantMedia();
          });

          callObject.on("track-stopped", () => {
            updateParticipantMedia();
          });

          callObject.on("participant-left", (event: any) => {
            activatedRef.current = false;
            updateParticipantMedia();
            if (event.participant && !event.participant.local) {
              toast({
                title: "Partner disconnected",
                description: "The other person has left the call.",
              });
              setTimeout(() => handleLeaveCall(), 1500);
            }
          });

          callObject.on("left-meeting", () => handleLeaveCall());

          callObject.on("error", (e: any) => {
            console.error("Daily error:", e);
            setError("There was an issue with the video call.");
            setCallState("error");
          });

          console.log("Joining Daily room:", data.roomUrl, "as", displayName);
          callObject.join({ url: data.roomUrl, userName: displayName });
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
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [callRequestId, user, queueType, handleLeaveCall, toast, notifyJoined, tryActivateCallFromParticipants, updateParticipantMedia]);

  const toggleAudio = () => {
    if (dailyRef.current) {
      dailyRef.current.setLocalAudio(!isAudioOn);
      setIsAudioOn(!isAudioOn);
    }
  };

  // Format time remaining
  const formatTime = (seconds: number) => {
    return `0:${seconds.toString().padStart(2, "0")}`;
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

  const showSpinner = callState !== "active" && callState !== "error" && callState !== "ended";
  const showVideo = callState === "active";

  return (
    <>
      <div className="fixed inset-0 bg-black">
        {/* Full-screen video area: remote (main) + local (small self-view) — no Daily iframe UI */}
        <div className="absolute inset-0">
          {showSpinner && (
            <div className="absolute inset-0 flex items-center justify-center bg-background z-20">
              <div className="text-center">
                <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
                <p className="text-muted-foreground">{getLoadingMessage()}</p>
              </div>
            </div>
          )}

          {/* Remote participant — fills window */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${showVideo ? "opacity-100" : "opacity-0 pointer-events-none"}`}
            style={{ backgroundColor: "var(--background)" }}
          />

          {/* TLKD.com branding — top-left over remote (partner) video, larger instance */}
          {showVideo && (
            <span className="app-name !bg-white absolute top-4 left-4 z-10 text-2xl md:text-3xl px-4 py-2">
              TLKD.com
            </span>
          )}

          {/* Local participant — small self-view, top-right; TLKD.com centered on bottom, half overlapping */}
          <div className={`absolute top-4 right-4 flex flex-col items-center transition-opacity duration-300 ${showVideo ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-28 h-36 sm:w-32 sm:h-40 md:w-36 md:h-48 object-cover rounded-xl border-2 border-white/30 shadow-lg bg-muted"
              style={{ transform: "scaleX(-1)" }}
            />
            <span className="app-name !bg-white -mt-4 relative z-10">TLKD.com</span>
          </div>
        </div>

        {/* Timer display - top center */}
        {showVideo && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md ${
              timeRemaining <= 10 
                ? "bg-red-500/80 text-white" 
                : "bg-black/50 text-white"
            }`}>
              <Clock className="w-4 h-4" />
              <span className="font-bold text-lg tabular-nums">{formatTime(timeRemaining)}</span>
            </div>
          </div>
        )}

        {/* Floating Controls Overlay - positioned at bottom */}
        {showVideo && (
          <div className="absolute bottom-0 left-0 right-0 z-30 pointer-events-none">
            {/* Gradient fade for better visibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
            
            {/* Controls container with safe area */}
            <div className="relative px-4 pb-8 pt-16 pointer-events-auto">
              {/* Action buttons row */}
              <div className="flex items-center justify-center gap-4 mb-4">
                {/* Like button */}
                <Button
                  variant="ghost"
                  size="lg"
                  className={`rounded-full w-14 h-14 backdrop-blur-md transition-all ${
                    hasLiked 
                      ? "bg-pink-500 text-white" 
                      : "bg-white/20 hover:bg-white/30 text-white"
                  }`}
                  onClick={handleLike}
                  disabled={hasLiked}
                >
                  <Heart className={`w-6 h-6 ${hasLiked ? "fill-current" : ""}`} />
                </Button>

                {/* Report button */}
                <Button
                  variant="ghost"
                  size="lg"
                  className="rounded-full w-14 h-14 backdrop-blur-md bg-white/20 hover:bg-orange-500/80 text-white transition-all"
                  onClick={() => setShowReportDialog(true)}
                >
                  <Flag className="w-6 h-6" />
                </Button>
              </div>

              {/* Media controls row */}
              <div className="flex items-center justify-center gap-4">
                {/* End call button - larger and red */}
                <Button
                  variant="ghost"
                  size="lg"
                  className="rounded-full w-16 h-16 bg-red-500 hover:bg-red-600 text-white"
                  onClick={handleLeaveCall}
                >
                  <PhoneOff className="w-7 h-7" />
                </Button>

                {/* Audio toggle */}
                <Button
                  variant="ghost"
                  size="lg"
                  className={`rounded-full w-12 h-12 backdrop-blur-md transition-all ${
                    isAudioOn 
                      ? "bg-white/20 hover:bg-white/30 text-white" 
                      : "bg-red-500/90 hover:bg-red-600 text-white"
                  }`}
                  onClick={toggleAudio}
                >
                  {isAudioOn ? (
                    <Mic className="w-5 h-5" />
                  ) : (
                    <MicOff className="w-5 h-5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Report Dialog */}
      <AlertDialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Report User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to report this user? This will also block them from appearing in your queue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReport} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Report & Block
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

// Extend Window interface for Daily
declare global {
  interface Window {
    Daily: any;
  }
}

export default VideoCall;
