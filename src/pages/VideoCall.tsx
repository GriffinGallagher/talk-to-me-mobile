import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Video, VideoOff, Mic, MicOff, PhoneOff, Loader2 } from "lucide-react";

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

  const callRequestId = searchParams.get("requestId");
  const queueType = searchParams.get("queue") || "local";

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

        if (callRequest.status !== "accepted") {
          throw new Error("Call request not accepted");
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

  const handleLeaveCall = async () => {
    if (dailyRef.current) {
      await dailyRef.current.leave();
      dailyRef.current.destroy();
    }

    toast({
      title: "Call ended",
      description: "You have left the video call.",
    });

    // Navigate back to the queue
    navigate(`/${queueType}-queue`);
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
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Unable to Join Call</h1>
          <p className="text-muted-foreground mb-6">{error}</p>
          <Button onClick={() => navigate(`/${queueType}-queue`)}>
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
