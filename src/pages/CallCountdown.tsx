import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { User, MapPin, Globe, GraduationCap, Check, Loader2 } from "lucide-react";

const CallCountdown = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  
  const requestId = searchParams.get("requestId");
  const queueType = (searchParams.get("queue") as "local" | "national" | "university") || "local";
  
  const [countdown, setCountdown] = useState(5);
  const [partnerProfile, setPartnerProfile] = useState<{
    first_name: string;
    age: number;
    city?: string | null;
    state?: string | null;
  } | null>(null);
  const [partnerPhotoUrl, setPartnerPhotoUrl] = useState<string | null>(null);
  const [isInviter, setIsInviter] = useState(false);
  const [bothReady, setBothReady] = useState(false);
  const [waitingForPartner, setWaitingForPartner] = useState(true);
  const [requestCancelled, setRequestCancelled] = useState(false);
  
  const hasMarkedReady = useRef(false);
  const returnRoute =
    queueType === "national"
      ? "/national-queue"
      : queueType === "university"
        ? "/university-queue"
        : "/local-queue";

  // Fetch current user and request details, mark as ready
  useEffect(() => {
    const initialize = async () => {
      if (!requestId) {
        console.log("CallCountdown: No requestId, redirecting");
        navigate(returnRoute);
        return;
      }

      if (!user) {
        console.log("CallCountdown: No user yet, waiting...");
        return;
      }

      console.log("CallCountdown: Initializing for request", requestId, "user", user.id);

      // Fetch the call request
      const { data: request, error } = await supabase
        .from("call_requests")
        .select("*")
        .eq("id", requestId)
        .single();

      if (error || !request) {
        console.error("CallCountdown: Request not found:", error);
        toast({
          title: "Request not found",
          description: "The call request could not be found.",
          variant: "destructive",
        });
        navigate(returnRoute);
        return;
      }

      console.log("CallCountdown: Request state", {
        status: request.status,
        inviter_ready: request.inviter_ready,
        invitee_ready: request.invitee_ready,
        from_user_id: request.from_user_id,
        to_user_id: request.to_user_id,
      });

      // Check if request is in a valid state
      if (request.status === "cancelled" || request.status === "ignored") {
        toast({
          title: "Request cancelled",
          description: "The call request was cancelled.",
          variant: "destructive",
        });
        navigate(returnRoute);
        return;
      }

      // Verify request is accepted
      if (request.status !== "accepted") {
        toast({
          title: "Request not accepted",
          description: "The call request is not yet accepted.",
          variant: "destructive",
        });
        navigate(returnRoute);
        return;
      }

      // Determine if current user is inviter or invitee
      const userIsInviter = request.from_user_id === user.id;
      setIsInviter(userIsInviter);

      // Determine partner ID
      const partnerId = userIsInviter ? request.to_user_id : request.from_user_id;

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

      // Check if both are already ready (set during acceptance)
      // This avoids redundant updates and ensures immediate countdown start
      if (request.inviter_ready && request.invitee_ready) {
        console.log("Both users already ready - starting countdown immediately");
        setBothReady(true);
        setWaitingForPartner(false);
        hasMarkedReady.current = true;
        return; // Skip redundant DB update
      }

      // Mark this user as ready (only once) - fallback for older requests
      if (!hasMarkedReady.current) {
        hasMarkedReady.current = true;
        
        const readyColumn = userIsInviter ? "inviter_ready" : "invitee_ready";
        const { error: updateError } = await supabase
          .from("call_requests")
          .update({ [readyColumn]: true })
          .eq("id", requestId);

        if (updateError) {
          console.error("Error marking ready:", updateError);
        }

        // Check if both are now ready
        const { data: updatedRequest } = await supabase
          .from("call_requests")
          .select("inviter_ready, invitee_ready")
          .eq("id", requestId)
          .single();

        if (updatedRequest?.inviter_ready && updatedRequest?.invitee_ready) {
          setBothReady(true);
          setWaitingForPartner(false);
        }
      }
    };

    initialize();
  }, [requestId, user, navigate, returnRoute, toast]);

  // Subscribe to request changes for ready status and cancellation
  useEffect(() => {
    if (!requestId) return;

    const channel = supabase
      .channel(`countdown-${requestId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "call_requests",
          filter: `id=eq.${requestId}`,
        },
        (payload) => {
          const newData = payload.new as any;
          
          // Check for cancellation
          if (newData.status === "cancelled" || newData.status === "ignored") {
            setRequestCancelled(true);
            toast({
              title: "Call cancelled",
              description: "The other user cancelled the call.",
              variant: "destructive",
            });
            navigate(returnRoute);
            return;
          }
          
          // Check if both users are ready
          if (newData.inviter_ready && newData.invitee_ready) {
            setBothReady(true);
            setWaitingForPartner(false);
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [requestId, navigate, returnRoute, toast]);

  // Countdown timer - only starts when both are ready
  useEffect(() => {
    if (!bothReady || requestCancelled) return;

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
  }, [bothReady, requestCancelled]);

  // Navigate to video call when countdown reaches 0
  useEffect(() => {
    if (countdown === 0 && bothReady && !requestCancelled) {
      navigate(`/video-call?requestId=${requestId}&queue=${queueType}`);
    }
  }, [countdown, bothReady, requestCancelled, requestId, queueType, navigate]);

  // Timeout for waiting - if partner doesn't arrive in 30 seconds, show error
  useEffect(() => {
    if (bothReady || requestCancelled) return;

    const timeout = setTimeout(() => {
      if (!bothReady) {
        toast({
          title: "Partner didn't join",
          description: "The other user didn't join in time. Please try again.",
          variant: "destructive",
        });
        // Reset the request
        handleCancel();
      }
    }, 30000);

    return () => clearTimeout(timeout);
  }, [bothReady, requestCancelled]);

  // Handle leaving early / cancelling
  const handleCancel = useCallback(async () => {
    if (!requestId || !user) return;

    try {
      // Reset the ready states and cancel the request
      await supabase
        .from("call_requests")
        .update({ 
          status: "cancelled",
          inviter_ready: false,
          invitee_ready: false,
          room_created: false
        })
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
  }, [requestId, user, navigate, returnRoute, toast]);

  const QueueIcon = queueType === "national" ? Globe : MapPin;
  const queueLabel = queueType === "national" ? "National Queue" : "Local Queue";
  const queueColor = queueType === "national" ? "text-accent" : "text-primary";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="flex flex-col items-center text-center max-w-sm mx-auto animate-fade-in">
        {/* Header: TLKD in line with queue badge */}
        <div className="flex items-center justify-center gap-4 mb-6 w-full">
          <span className="app-name flex-shrink-0">TLKD</span>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted">
            <QueueIcon className={`w-4 h-4 ${queueColor}`} />
            <span className={`text-sm font-medium ${queueColor}`}>{queueLabel}</span>
          </div>
        </div>

        {/* Status Badge */}
        {waitingForPartner ? (
          <div className="flex items-center gap-2 mb-6 px-4 py-2 rounded-full bg-muted text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="font-medium">Waiting for {partnerProfile?.first_name || "partner"}...</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 mb-6 px-4 py-2 rounded-full bg-primary/20 text-primary">
            <Check className="w-5 h-5" />
            <span className="font-medium">Both Ready!</span>
          </div>
        )}

        {/* Partner Photo */}
        <div className="relative mb-6">
          <div className={`w-32 h-32 rounded-full overflow-hidden bg-muted border-4 ${bothReady ? 'border-primary/50' : 'border-muted-foreground/20'} transition-colors`}>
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
          {waitingForPartner && (
            <div className="absolute inset-0 rounded-full border-4 border-primary/30 animate-ping" />
          )}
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
        {queueType === "university" && (
          <p className="text-sm text-muted-foreground mb-6">University Queue</p>
        )}

        {/* Countdown or Waiting Display */}
        <div className="mb-8">
          {waitingForPartner ? (
            <>
              <p className="text-muted-foreground mb-4">Waiting for them to join...</p>
              <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center mx-auto">
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
              </div>
            </>
          ) : (
            <>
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
            </>
          )}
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
