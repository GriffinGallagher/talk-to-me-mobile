import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Video, VideoOff, Mic, MicOff, PhoneOff, Loader2, AlertCircle } from "lucide-react";

const VideoCall = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const callFrameRef = useRef<HTMLDivElement>(null);
  const dailyRef = useRef<any>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roomUrl, setRoomUrl] = useState<string | null>(null);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [partnerJoined, setPartnerJoined] = useState(false);
  const [waitingForPartner, setWaitingForPartner] = useState(true);

  const callRequestId = searchParams.get("requestId");
  const queueType = searchParams.get("queue") || "local";
  const returnRoute = `/${queueType}-queue`;

  useEffect(() => {
    const initializeCall = async () => {
      if (!callRequestId) {
        setError("No call request specified");
        setLoading(false);
        return;
      }

      try {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          navigate("/login");
          return;
        }

        // Fetch the call request to get participants
        const { data: callRequest, error: fetchError } = await supabase
          .from("call_requests")
          .select("*")
          .eq("id", callRequestId)
          .single();

        if (fetchError || !callRequest) {
          throw new Error("Call request not found");
        }

        // Check request status
        if (callRequest.status === "cancelled" || callRequest.status === "ignored") {
          throw new Error("Call was cancelled");
        }

        if (callRequest.status !== "accepted") {
          throw new Error("Call request not accepted");
        }

        // Verify both users are ready
        if (!callRequest.inviter_ready || !callRequest.invitee_ready) {
          throw new Error("Both users must be ready to join the call");
        }

        // Verify current user is a participant
        if (callRequest.from_user_id !== user.id && callRequest.to_user_id !== user.id) {
          throw new Error("You are not a participant in this call");
        }

        // Create or get the Daily room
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

        console.log("Room URL:", data.roomUrl);
        setRoomUrl(data.roomUrl);

        // Mark room as created
        await supabase
          .from("call_requests")
          .update({ room_created: true })
          .eq("id", callRequestId);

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
        await new Promise((resolve) => {
          const checkDaily = () => {
            if (window.Daily) {
              resolve(true);
            } else {
              setTimeout(checkDaily, 100);
            }
          };
          checkDaily();
        });

        // Create the call frame
        if (callFrameRef.current && window.Daily) {
          const callFrame = window.Daily.createFrame(callFrameRef.current, {
            iframeStyle: {
              width: "100%",
              height: "100%",
              border: "0",
              borderRadius: "12px",
            },
            showLeaveButton: false,
            showFullscreenButton: true,
          });

          dailyRef.current = callFrame;

          // Track when participants join
          callFrame.on("participant-joined", (event: any) => {
            console.log("Participant joined:", event);
            if (event.participant && !event.participant.local) {
              setPartnerJoined(true);
              setWaitingForPartner(false);
            }
          });

          // Track when participants leave
          callFrame.on("participant-left", (event: any) => {
            console.log("Participant left:", event);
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
            toast({
              title: "Call Error",
              description: "There was an issue with the video call.",
              variant: "destructive",
            });
          });

          await callFrame.join({ url: data.roomUrl });
          
          // Check for existing participants
          const participants = callFrame.participants();
          const remoteParticipants = Object.values(participants).filter((p: any) => !p.local);
          if (remoteParticipants.length > 0) {
            setPartnerJoined(true);
            setWaitingForPartner(false);
          }

          setLoading(false);
        }
      } catch (err: any) {
        console.error("Initialize call error:", err);
        setError(err.message || "Failed to initialize call");
        setLoading(false);
      }
    };

    initializeCall();

    return () => {
      if (dailyRef.current) {
        dailyRef.current.destroy();
      }
    };
  }, [callRequestId, navigate, toast, queueType]);

  // Partner join timeout - if they don't join in 30 seconds, end the call
  useEffect(() => {
    if (!loading && waitingForPartner && !error) {
      const timeout = setTimeout(() => {
        if (waitingForPartner) {
          toast({
            title: "Partner didn't join",
            description: "The other person didn't join the call in time.",
            variant: "destructive",
          });
          handleLeaveCall();
        }
      }, 30000);

      return () => clearTimeout(timeout);
    }
  }, [loading, waitingForPartner, error]);

  const handleLeaveCall = async () => {
    if (dailyRef.current) {
      try {
        await dailyRef.current.leave();
        dailyRef.current.destroy();
      } catch (e) {
        console.error("Error leaving call:", e);
      }
    }

    // Mark the call request as completed
    if (callRequestId) {
      await supabase
        .from("call_requests")
        .update({ 
          status: "completed",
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
  };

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

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Video Container */}
      <div className="flex-1 relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background z-10">
            <div className="text-center">
              <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Joining video call...</p>
            </div>
          </div>
        )}
        
        {/* Waiting for partner overlay */}
        {!loading && waitingForPartner && (
          <div className="absolute top-4 left-0 right-0 z-10 flex justify-center">
            <div className="bg-card/90 backdrop-blur-sm px-4 py-2 rounded-full flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Waiting for partner to join...</span>
            </div>
          </div>
        )}
        
        <div 
          ref={callFrameRef} 
          className="w-full h-full"
          style={{ minHeight: "calc(100vh - 100px)" }}
        />
      </div>

      {/* Controls */}
      <div className="bg-card/90 backdrop-blur-sm p-4 safe-area-bottom">
        <div className="flex items-center justify-center gap-4">
          <Button
            variant={isVideoOn ? "secondary" : "destructive"}
            size="lg"
            className="rounded-full w-14 h-14"
            onClick={toggleVideo}
          >
            {isVideoOn ? (
              <Video className="w-6 h-6" />
            ) : (
              <VideoOff className="w-6 h-6" />
            )}
          </Button>

          <Button
            variant={isAudioOn ? "secondary" : "destructive"}
            size="lg"
            className="rounded-full w-14 h-14"
            onClick={toggleAudio}
          >
            {isAudioOn ? (
              <Mic className="w-6 h-6" />
            ) : (
              <MicOff className="w-6 h-6" />
            )}
          </Button>

          <Button
            variant="destructive"
            size="lg"
            className="rounded-full w-14 h-14"
            onClick={handleLeaveCall}
          >
            <PhoneOff className="w-6 h-6" />
          </Button>
        </div>
      </div>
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
