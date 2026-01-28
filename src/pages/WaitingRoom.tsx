import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCallRequests } from "@/hooks/useCallRequests";
import { Button } from "@/components/ui/button";
import { Loader2, User, X, MapPin, Globe } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const WaitingRoom = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const queueType = (searchParams.get("queue") as "local" | "national") || "local";
  
  const [targetProfile, setTargetProfile] = useState<{
    first_name: string;
    age: number;
    city?: string | null;
    state?: string | null;
  } | null>(null);
  const [targetPhotoUrl, setTargetPhotoUrl] = useState<string | null>(null);

  const returnRoute = queueType === "national" ? "/national-queue" : "/local-queue";

  const { outgoingRequest, cancelRequest, loading } = useCallRequests(user?.id || null, {
    queueType,
  });

  // Fetch target user's profile
  useEffect(() => {
    const fetchTargetProfile = async () => {
      if (!outgoingRequest) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, age, city, state")
        .eq("user_id", outgoingRequest.to_user_id)
        .maybeSingle();

      if (profile) {
        setTargetProfile(profile);
      }

      // Fetch photo
      const { data: photos } = await supabase
        .from("profile_photos")
        .select("storage_path")
        .eq("user_id", outgoingRequest.to_user_id)
        .order("display_order", { ascending: true })
        .limit(1);

      if (photos && photos.length > 0) {
        const { data } = supabase.storage
          .from("profile-photos")
          .getPublicUrl(photos[0].storage_path);
        setTargetPhotoUrl(data.publicUrl);
      }
    };

    fetchTargetProfile();
  }, [outgoingRequest]);

  // Watch for request status changes
  useEffect(() => {
    if (!outgoingRequest) {
      console.log("WaitingRoom: No outgoing request");
      return;
    }

    console.log("WaitingRoom: Watching request", outgoingRequest.id, "status:", outgoingRequest.status);

    if (outgoingRequest.status === "accepted") {
      // Request was accepted - navigate to countdown
      console.log("WaitingRoom: Request accepted! Navigating to countdown");
      toast({
        title: "Request accepted!",
        description: `${targetProfile?.first_name || "Your match"} accepted your request.`,
      });
      navigate(`/call-countdown?requestId=${outgoingRequest.id}&queue=${queueType}`);
    } else if (outgoingRequest.status === "ignored") {
      console.log("WaitingRoom: Request ignored");
      toast({
        title: "Request declined",
        description: `${targetProfile?.first_name || "The user"} declined your request.`,
        variant: "destructive",
      });
      navigate(returnRoute);
    } else if (outgoingRequest.status === "cancelled") {
      console.log("WaitingRoom: Request cancelled");
      navigate(returnRoute);
    }
  }, [outgoingRequest?.status, outgoingRequest?.id, navigate, returnRoute, queueType, toast, targetProfile?.first_name]);

  // If no outgoing request exists (cancelled, ignored, or completed), redirect back
  // But only if we're not in the middle of navigating to countdown
  useEffect(() => {
    if (user && !outgoingRequest && !loading) {
      // Give a brief delay to allow for navigation to countdown if request was just accepted
      const timeout = setTimeout(() => {
        navigate(returnRoute);
      }, 500);
      return () => clearTimeout(timeout);
    }
  }, [user, outgoingRequest, loading, navigate, returnRoute]);

  const handleCancel = async () => {
    await cancelRequest();
    toast({
      title: "Request cancelled",
      description: "Your call request has been cancelled.",
    });
    navigate(returnRoute);
  };

  if (!outgoingRequest) {
    return (
      <div className="screen-container items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const QueueIcon = queueType === "national" ? Globe : MapPin;
  const queueLabel = queueType === "national" ? "National Queue" : "Local Queue";
  const queueColor = queueType === "national" ? "text-accent" : "text-primary";

  return (
    <div className="screen-container items-center justify-center">
      <div className="flex flex-col items-center text-center max-w-sm mx-auto">
        {/* Queue Badge */}
        <div className={`flex items-center gap-1.5 mb-6 px-3 py-1.5 rounded-full bg-muted`}>
          <QueueIcon className={`w-4 h-4 ${queueColor}`} />
          <span className={`text-sm font-medium ${queueColor}`}>{queueLabel}</span>
        </div>

        {/* Profile Photo */}
        <div className="relative mb-6">
          <div className="w-32 h-32 rounded-full overflow-hidden bg-muted border-4 border-primary/20">
            {targetPhotoUrl ? (
              <img
                src={targetPhotoUrl}
                alt={targetProfile?.first_name || "User"}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <User className="w-16 h-16 text-muted-foreground" />
              </div>
            )}
          </div>
          {/* Pulsing ring animation */}
          <div className="absolute inset-0 rounded-full border-4 border-primary/30 animate-ping" />
        </div>

        {/* Waiting Text */}
        <h1 className="text-2xl font-bold font-display text-foreground mb-2">
          Waiting for {targetProfile?.first_name || "them"}...
        </h1>
        
        {/* Location info for local queue */}
        {queueType === "local" && targetProfile?.city && targetProfile?.state && (
          <p className="text-sm text-muted-foreground mb-2">
            {targetProfile.city}, {targetProfile.state}
          </p>
        )}
        
        <p className="text-muted-foreground mb-8">
          Waiting for them to accept your request
        </p>

        {/* Loading Indicator */}
        <div className="flex items-center gap-2 text-primary mb-8">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-sm">Request pending</span>
        </div>

        {/* Cancel Button */}
        <Button
          variant="outline"
          onClick={handleCancel}
          disabled={loading}
          className="gap-2"
        >
          <X className="w-4 h-4" />
          Cancel Request
        </Button>
      </div>
    </div>
  );
};

export default WaitingRoom;
