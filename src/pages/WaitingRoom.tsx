import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCallRequests } from "@/hooks/useCallRequests";
import { Button } from "@/components/ui/button";
import { Loader2, User, X, MapPin, Globe, GraduationCap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CallRequestRow {
  id: string;
  from_user_id: string;
  to_user_id: string;
  status: string;
  inviter_ready: boolean | null;
  invitee_ready: boolean | null;
}

const WaitingRoom = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const requestIdFromUrl = searchParams.get("requestId");
  const queueType = (searchParams.get("queue") as "local" | "national" | "university") || "local";
  const [profileUniversityId, setProfileUniversityId] = useState<string | null>(null);
  
  const [targetProfile, setTargetProfile] = useState<{
    first_name: string;
    age: number;
    city?: string | null;
    state?: string | null;
  } | null>(null);
  const [targetPhotoUrl, setTargetPhotoUrl] = useState<string | null>(null);

  // Invitee flow: we accepted a request and are waiting for inviter to join
  const [acceptedRequestAsInvitee, setAcceptedRequestAsInvitee] = useState<CallRequestRow | null>(null);
  const [inviterProfile, setInviterProfile] = useState<{ first_name: string; city?: string | null; state?: string | null } | null>(null);
  const [inviterPhotoUrl, setInviterPhotoUrl] = useState<string | null>(null);
  const [inviteeRequestLoading, setInviteeRequestLoading] = useState(true);

  const returnRoute =
    queueType === "national"
      ? "/national-queue"
      : queueType === "university"
        ? "/university-queue"
        : "/local-queue";

  const { outgoingRequest, cancelRequest, cancelRequestById, loading } = useCallRequests(user?.id || null, {
    queueType,
    universityId: queueType === "university" ? profileUniversityId : null,
  });

  const isInvitee = !!acceptedRequestAsInvitee;

  useEffect(() => {
    if (!user || queueType !== "university") return;
    supabase
      .from("profiles")
      .select("university_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setProfileUniversityId(data?.university_id ?? null));
  }, [user, queueType]);

  // Invitee: we have requestId in URL but no outgoing request (we accepted). Load request and inviter profile.
  useEffect(() => {
    if (!requestIdFromUrl || !user) return;
    if (outgoingRequest?.id === requestIdFromUrl) return;

    let cancelled = false;
    setInviteeRequestLoading(true);

    const load = async () => {
      const { data: request, error } = await supabase
        .from("call_requests")
        .select("id, from_user_id, to_user_id, status, inviter_ready, invitee_ready")
        .eq("id", requestIdFromUrl)
        .maybeSingle();

      if (cancelled || error || !request) {
        if (!cancelled) setInviteeRequestLoading(false);
        return;
      }

      if (request.to_user_id !== user.id) {
        setInviteeRequestLoading(false);
        return;
      }

      if (request.status !== "accepted") {
        setInviteeRequestLoading(false);
        navigate(returnRoute);
        return;
      }

      setAcceptedRequestAsInvitee(request as CallRequestRow);

      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, city, state")
        .eq("user_id", request.from_user_id)
        .maybeSingle();
      if (profile && !cancelled) setInviterProfile(profile);

      const { data: photos } = await supabase
        .from("profile_photos")
        .select("storage_path")
        .eq("user_id", request.from_user_id)
        .order("display_order", { ascending: true })
        .limit(1);
      if (photos?.length && !cancelled) {
        const { data } = supabase.storage.from("profile-photos").getPublicUrl(photos[0].storage_path);
        setInviterPhotoUrl(data.publicUrl);
      }

      setInviteeRequestLoading(false);
    };

    load();
    return () => { cancelled = true; };
  }, [requestIdFromUrl, user?.id, outgoingRequest?.id, loading, navigate, returnRoute]);

  // Fetch target user's profile (inviter view: person we're waiting on to accept)
  useEffect(() => {
    if (!outgoingRequest) return;

    const fetchTargetProfile = async () => {
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, age, city, state")
        .eq("user_id", outgoingRequest.to_user_id)
        .maybeSingle();

      if (profile) setTargetProfile(profile);

      const { data: photos } = await supabase
        .from("profile_photos")
        .select("storage_path")
        .eq("user_id", outgoingRequest.to_user_id)
        .order("display_order", { ascending: true })
        .limit(1);

      if (photos?.length) {
        const { data } = supabase.storage.from("profile-photos").getPublicUrl(photos[0].storage_path);
        setTargetPhotoUrl(data.publicUrl);
      }
    };

    fetchTargetProfile();
  }, [outgoingRequest]);

  // Invitee: subscribe to request; when inviter_ready becomes true, go to countdown
  useEffect(() => {
    if (!acceptedRequestAsInvitee?.id) return;

    const channel = supabase
      .channel(`waiting_room_invitee_${acceptedRequestAsInvitee.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "call_requests",
          filter: `id=eq.${acceptedRequestAsInvitee.id}`,
        },
        (payload) => {
          const row = payload.new as CallRequestRow;
          if (row.inviter_ready) {
            navigate(`/call-countdown?requestId=${acceptedRequestAsInvitee.id}&queue=${queueType}`);
          }
          if (row.status === "cancelled") {
            toast({ title: "Call cancelled", variant: "destructive" });
            navigate(returnRoute);
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [acceptedRequestAsInvitee?.id, queueType, navigate, returnRoute, toast]);

  // Watch for request status changes (inviter view)
  useEffect(() => {
    if (!outgoingRequest) return;

    if (outgoingRequest.status === "accepted") {
      toast({
        title: "Request accepted!",
        description: `${targetProfile?.first_name || "Your match"} accepted your request.`,
      });
      navigate(`/call-countdown?requestId=${outgoingRequest.id}&queue=${queueType}`);
    } else if (outgoingRequest.status === "ignored") {
      toast({
        title: "Request declined",
        description: `${targetProfile?.first_name || "The user"} declined your request.`,
        variant: "destructive",
      });
      navigate(returnRoute);
    } else if (outgoingRequest.status === "cancelled") {
      navigate(returnRoute);
    }
  }, [outgoingRequest?.status, outgoingRequest?.id, navigate, returnRoute, queueType, toast, targetProfile?.first_name]);

  // Redirect back only when we have no role in this request (not inviter, not invitee, not still loading)
  useEffect(() => {
    if (!user || loading || inviteeRequestLoading) return;
    if (outgoingRequest) return;
    if (acceptedRequestAsInvitee) return;
    const timeout = setTimeout(() => navigate(returnRoute), 500);
    return () => clearTimeout(timeout);
  }, [user, outgoingRequest, acceptedRequestAsInvitee, loading, inviteeRequestLoading, navigate, returnRoute]);

  const handleCancel = async () => {
    if (isInvitee && acceptedRequestAsInvitee) {
      await cancelRequestById(acceptedRequestAsInvitee.id);
    } else {
      await cancelRequest();
    }
    toast({
      title: "Request cancelled",
      description: "Your call request has been cancelled.",
    });
    navigate(returnRoute);
  };

  // Still loading: invitee flow fetching request, or inviter flow waiting for useCallRequests
  if (!outgoingRequest && !acceptedRequestAsInvitee && (loading || inviteeRequestLoading)) {
    return (
      <div className="screen-container items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Invitee view: waiting for inviter to join
  if (acceptedRequestAsInvitee) {
    const QueueIcon =
      queueType === "national" ? Globe : queueType === "university" ? GraduationCap : MapPin;
    const queueLabel =
      queueType === "national"
        ? "National Queue"
        : queueType === "university"
          ? "University Queue"
          : "Local Queue";
    const queueColor =
      queueType === "national"
        ? "text-accent"
        : queueType === "university"
          ? "text-amber-600 dark:text-amber-400"
          : "text-primary";

    return (
      <div className="screen-container items-center justify-center">
        <div className="flex flex-col items-center text-center max-w-sm mx-auto">
          {/* Header: TLKD in line with queue badge */}
          <div className="flex items-center justify-center gap-4 mb-6 w-full">
            <span className="app-name flex-shrink-0">TLKD</span>
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted`}>
              <QueueIcon className={`w-4 h-4 ${queueColor}`} />
              <span className={`text-sm font-medium ${queueColor}`}>{queueLabel}</span>
            </div>
          </div>
          <div className="relative mb-6">
            <div className="w-32 h-32 rounded-full overflow-hidden bg-muted border-4 border-primary/20">
              {inviterPhotoUrl ? (
                <img
                  src={inviterPhotoUrl}
                  alt={inviterProfile?.first_name || "User"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <User className="w-16 h-16 text-muted-foreground" />
                </div>
              )}
            </div>
          </div>
          <h1 className="text-2xl font-bold font-display text-foreground mb-2">
            Waiting for {inviterProfile?.first_name || "them"} to join...
          </h1>
          {queueType === "local" && inviterProfile?.city && inviterProfile?.state && (
            <p className="text-sm text-muted-foreground mb-2">
              {inviterProfile.city}, {inviterProfile.state}
            </p>
          )}
          <p className="text-muted-foreground mb-8">
            They accepted your request. The call will start when they join.
          </p>
          <div className="flex items-center gap-2 text-primary mb-8">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Waiting for them to join</span>
          </div>
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={loading}
            className="gap-2"
          >
            <X className="w-4 h-4" />
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  if (!outgoingRequest) {
    return (
      <div className="screen-container items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const QueueIcon =
    queueType === "national" ? Globe : queueType === "university" ? GraduationCap : MapPin;
  const queueLabel =
    queueType === "national"
      ? "National Queue"
      : queueType === "university"
        ? "University Queue"
        : "Local Queue";
  const queueColor =
    queueType === "national"
      ? "text-accent"
      : queueType === "university"
        ? "text-amber-600 dark:text-amber-400"
        : "text-primary";

  return (
    <div className="screen-container items-center justify-center">
      <div className="flex flex-col items-center text-center max-w-sm mx-auto">
        {/* Header: TLKD in line with queue badge */}
        <div className="flex items-center justify-center gap-4 mb-6 w-full">
          <span className="app-name flex-shrink-0">TLKD</span>
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted`}>
            <QueueIcon className={`w-4 h-4 ${queueColor}`} />
            <span className={`text-sm font-medium ${queueColor}`}>{queueLabel}</span>
          </div>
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
