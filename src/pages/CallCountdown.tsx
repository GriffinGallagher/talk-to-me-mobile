import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { User, MapPin, Globe, Check } from "lucide-react";

const CallCountdown = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  
  const requestId = searchParams.get("requestId");
  const queueType = (searchParams.get("queue") as "local" | "national") || "local";
  
  const [countdown, setCountdown] = useState(5);
  const [partnerProfile, setPartnerProfile] = useState<{
    first_name: string;
    age: number;
    city?: string | null;
    state?: string | null;
  } | null>(null);
  const [partnerPhotoUrl, setPartnerPhotoUrl] = useState<string | null>(null);
  const [requestStatus, setRequestStatus] = useState<string>("accepted");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const returnRoute = queueType === "national" ? "/national-queue" : "/local-queue";

  // Fetch current user and request details
  useEffect(() => {
    const initialize = async () => {
      if (!requestId) {
        navigate(returnRoute);
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }
      setCurrentUserId(user.id);

      // Fetch the call request
      const { data: request, error } = await supabase
        .from("call_requests")
        .select("*")
        .eq("id", requestId)
        .single();

      if (error || !request) {
        console.error("Request not found:", error);
        navigate(returnRoute);
        return;
      }

      // Verify request is accepted
      if (request.status !== "accepted") {
        toast({
          title: "Request cancelled",
          description: "The call request is no longer active.",
          variant: "destructive",
        });
        navigate(returnRoute);
        return;
      }

      // Determine partner ID
      const partnerId = request.from_user_id === user.id 
        ? request.to_user_id 
        : request.from_user_id;

      // Fetch partner profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, age, city, state")
        .eq("user_id", partnerId)
        .maybeSingle();

      if (profile) {
        setPartnerProfile(profile);
      }

      // Fetch partner photo
      const { data: photos } = await supabase
        .from("profile_photos")
        .select("storage_path")
        .eq("user_id", partnerId)
        .order("display_order", { ascending: true })
        .limit(1);

      if (photos && photos.length > 0) {
        const { data } = supabase.storage
          .from("profile-photos")
          .getPublicUrl(photos[0].storage_path);
        setPartnerPhotoUrl(data.publicUrl);
      }
    };

    initialize();
  }, [requestId, navigate, returnRoute, toast]);

  // Subscribe to request status changes (for cancellation detection)
  useEffect(() => {
    if (!requestId) return;

    const channel = supabase
      .channel(`request-${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "call_requests",
          filter: `id=eq.${requestId}`,
        },
        (payload) => {
          const newStatus = payload.new.status;
          setRequestStatus(newStatus);
          
          if (newStatus === "cancelled" || newStatus === "ignored") {
            toast({
              title: "Call cancelled",
              description: "The other user cancelled the call.",
              variant: "destructive",
            });
            navigate(returnRoute);
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [requestId, navigate, returnRoute, toast]);

  // Countdown timer
  useEffect(() => {
    if (requestStatus !== "accepted") return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [requestStatus]);

  // Navigate to video call when countdown reaches 0
  useEffect(() => {
    if (countdown === 0 && requestStatus === "accepted") {
      navigate(`/video-call?requestId=${requestId}&queue=${queueType}`);
    }
  }, [countdown, requestStatus, requestId, queueType, navigate]);

  // Handle leaving early
  const handleCancel = useCallback(async () => {
    if (!requestId || !currentUserId) return;

    try {
      await supabase
        .from("call_requests")
        .update({ status: "cancelled" })
        .eq("id", requestId);

      toast({
        title: "Call cancelled",
        description: "You cancelled the call.",
      });
      navigate(returnRoute);
    } catch (error) {
      console.error("Cancel error:", error);
      navigate(returnRoute);
    }
  }, [requestId, currentUserId, navigate, returnRoute, toast]);

  const QueueIcon = queueType === "national" ? Globe : MapPin;
  const queueLabel = queueType === "national" ? "National Queue" : "Local Queue";
  const queueColor = queueType === "national" ? "text-accent" : "text-primary";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="flex flex-col items-center text-center max-w-sm mx-auto animate-fade-in">
        {/* Queue Badge */}
        <div className="flex items-center gap-1.5 mb-6 px-3 py-1.5 rounded-full bg-muted">
          <QueueIcon className={`w-4 h-4 ${queueColor}`} />
          <span className={`text-sm font-medium ${queueColor}`}>{queueLabel}</span>
        </div>

        {/* Accepted Badge */}
        <div className="flex items-center gap-2 mb-6 px-4 py-2 rounded-full bg-primary/20 text-primary">
          <Check className="w-5 h-5" />
          <span className="font-medium">Call Accepted!</span>
        </div>

        {/* Partner Photo */}
        <div className="relative mb-6">
          <div className="w-32 h-32 rounded-full overflow-hidden bg-muted border-4 border-primary/30">
            {partnerPhotoUrl ? (
              <img
                src={partnerPhotoUrl}
                alt={partnerProfile?.first_name || "User"}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <User className="w-16 h-16 text-muted-foreground" />
              </div>
            )}
          </div>
        </div>

        {/* Partner Name */}
        <h2 className="text-xl font-semibold text-foreground mb-1">
          {partnerProfile?.first_name || "Your match"}, {partnerProfile?.age || "?"}
        </h2>
        
        {queueType === "local" && partnerProfile?.city && partnerProfile?.state && (
          <p className="text-sm text-muted-foreground mb-6">
            {partnerProfile.city}, {partnerProfile.state}
          </p>
        )}

        {/* Countdown Display */}
        <div className="mb-8">
          <p className="text-muted-foreground mb-4">Starting video call in...</p>
          <div className="relative">
            <div 
              className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mx-auto"
              style={{
                background: `conic-gradient(hsl(var(--primary)) ${((5 - countdown) / 5) * 100}%, hsl(var(--muted)) 0%)`,
              }}
            >
              <div className="w-20 h-20 rounded-full bg-background flex items-center justify-center">
                <span className="text-4xl font-bold text-primary animate-scale-in" key={countdown}>
                  {countdown}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Cancel Button */}
        <button
          onClick={handleCancel}
          className="text-muted-foreground hover:text-destructive transition-colors text-sm"
        >
          Cancel call
        </button>
      </div>
    </div>
  );
};

export default CallCountdown;
