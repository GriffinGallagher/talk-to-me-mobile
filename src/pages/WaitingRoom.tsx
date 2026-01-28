import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCallRequests } from "@/hooks/useCallRequests";
import { Button } from "@/components/ui/button";
import { Loader2, User, X } from "lucide-react";

const WaitingRoom = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [targetProfile, setTargetProfile] = useState<{
    first_name: string;
    age: number;
  } | null>(null);
  const [targetPhotoUrl, setTargetPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }
      setUserId(user.id);
    };
    getUser();
  }, [navigate]);

  const { outgoingRequest, cancelRequest, loading } = useCallRequests(userId);

  // Fetch target user's profile
  useEffect(() => {
    const fetchTargetProfile = async () => {
      if (!outgoingRequest) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, age")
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
    if (outgoingRequest?.status === "accepted") {
      // TODO: Navigate to call room when video calls are implemented
      navigate("/main-menu");
    } else if (outgoingRequest?.status === "ignored" || outgoingRequest?.status === "cancelled") {
      navigate("/local-queue");
    }
  }, [outgoingRequest?.status, navigate]);

  // If no outgoing request, redirect back
  useEffect(() => {
    if (userId && !outgoingRequest) {
      const timeout = setTimeout(() => {
        navigate("/local-queue");
      }, 1000);
      return () => clearTimeout(timeout);
    }
  }, [userId, outgoingRequest, navigate]);

  const handleCancel = async () => {
    await cancelRequest();
    navigate("/local-queue");
  };

  if (!outgoingRequest) {
    return (
      <div className="screen-container items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="screen-container items-center justify-center">
      <div className="flex flex-col items-center text-center max-w-sm mx-auto">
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
