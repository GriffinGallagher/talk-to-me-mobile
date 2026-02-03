import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, MapPin, Radio, Users, Inbox } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { LocationSelector } from "@/components/LocationSelector";
import { ProfileBrowser } from "@/components/ProfileBrowser";
import { RequestsList } from "@/components/RequestsList";
import { NewRequestBanner } from "@/components/NewRequestBanner";
import { AcceptedRequestBanner } from "@/components/AcceptedRequestBanner";
import { useOnlinePresence } from "@/hooks/useOnlinePresence";
import { useCallRequests } from "@/hooks/useCallRequests";

interface Profile {
  id: string;
  user_id: string;
  first_name: string;
  age: number;
  gender: string | null;
  city: string | null;
  state: string | null;
  age_preference_min: number | null;
  age_preference_max: number | null;
  face_verified?: boolean;
}

const LocalQueue = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showLocationEdit, setShowLocationEdit] = useState(false);
  const [isInQueue, setIsInQueue] = useState(false);
  const [activeTab, setActiveTab] = useState("browse");

  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  // Backend-authoritative: user_ids that pass RLS (mutual age + location + not blocked)
  const [allowedBrowsableUserIds, setAllowedBrowsableUserIds] = useState<string[]>([]);

  const { onlineUsers, isOnline, trackPresence, untrackPresence } = useOnlinePresence(
    profile?.city || null,
    profile?.state || null,
    profile?.user_id || null
  );

  // Fetch which online users we're allowed to see: RLS enforces mutual age + city/state + not blocked
  // Only clear when we have no profile; when candidateIds is empty (e.g. transient presence sync) keep previous list to avoid flash/blank
  useEffect(() => {
    if (!profile?.user_id) {
      setAllowedBrowsableUserIds([]);
      return;
    }
    const candidateIds = onlineUsers
      .filter((u) => !blockedUserIds.includes(u.user_id))
      .map((u) => u.user_id);
    if (candidateIds.length === 0) return;
    const run = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id")
        .in("user_id", candidateIds);
      if (error) {
        console.error("Error fetching browsable user IDs:", error);
        return;
      }
      setAllowedBrowsableUserIds((data ?? []).map((r) => r.user_id));
    };
    run();
  }, [profile?.user_id, onlineUsers, blockedUserIds]);

  // Display list: online, not blocked, and allowed by backend (mutual age + location)
  const filteredOnlineUsers = onlineUsers.filter(
    (u) =>
      !blockedUserIds.includes(u.user_id) &&
      allowedBrowsableUserIds.includes(u.user_id)
  );

  // Sort by age preference: closest to center of preferred range first. Safe for missing/undefined age.
  const sortedOnlineUsers = (() => {
    const min = profile?.age_preference_min ?? 18;
    const max = profile?.age_preference_max ?? 100;
    const mid = (min + max) / 2;
    const safeAge = (u: { age?: number }) =>
      typeof u.age === "number" && !Number.isNaN(u.age) ? u.age : mid;
    return [...filteredOnlineUsers].sort(
      (a, b) =>
        Math.abs(safeAge(a) - mid) - Math.abs(safeAge(b) - mid)
    );
  })();

  const handleUserBlocked = (blockedUserId: string) => {
    setBlockedUserIds((prev) => [...prev, blockedUserId]);
  };

  const { 
    incomingRequests, 
    acceptedOutgoingRequest,
    loading: requestLoading, 
    previousRequestCount,
    newestRequest,
    updatePreviousCount,
    sendRequest, 
    acceptRequest, 
    ignoreRequest,
    joinAcceptedCall,
    cancelRequestById,
    cancelOutgoingRequestsOnLeave,
  } = useCallRequests(profile?.user_id || null, {
    queueType: "local",
    city: profile?.city,
    state: profile?.state,
  });

  // Update previous count when switching to requests tab
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    if (value === "requests") {
      updatePreviousCount();
    }
  };

  const handleViewRequests = () => {
    setActiveTab("requests");
    updatePreviousCount();
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, user_id, first_name, age, gender, city, state, age_preference_min, age_preference_max, face_verified")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setProfile(data);
          // If no location set, show the location editor
          if (!data.city || !data.state) {
            setShowLocationEdit(true);
          }
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        toast({
          title: "Error",
          description: "Failed to load profile",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [user, toast]);

  // Mark as "in queue" when user has city/state (entered from main menu or has location)
  useEffect(() => {
    if (!profile || !profile.city || !profile.state || isInQueue) return;
    setIsInQueue(true);
  }, [profile?.id, profile?.city, profile?.state, isInQueue]);

  // Track presence only after channel is subscribed (so others see us)
  useEffect(() => {
    if (!isInQueue || !isOnline || !profile?.city || !profile?.state) return;
    trackPresence({
      id: profile.id,
      user_id: profile.user_id,
      first_name: profile.first_name,
      age: profile.age,
      gender: profile.gender,
      city: profile.city,
      state: profile.state,
      face_verified: profile.face_verified,
    });
  }, [isInQueue, isOnline, profile?.id, profile?.user_id, profile?.first_name, profile?.age, profile?.gender, profile?.city, profile?.state, profile?.face_verified, trackPresence]);

  const handleSaveLocation = async (city: string, state: string) => {
    if (!profile) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ city, state })
        .eq("user_id", profile.user_id);

      if (error) throw error;

      setProfile({ ...profile, city, state });
      setShowLocationEdit(false);
      toast({
        title: "Location saved",
        description: `Your location is set to ${city}, ${state}`,
      });
    } catch (error) {
      console.error("Error saving location:", error);
      toast({
        title: "Error",
        description: "Failed to save location",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLeaveQueue = async () => {
    await cancelOutgoingRequestsOnLeave();
    await untrackPresence();
    setIsInQueue(false);
  };

  // On unmount (navigate away or close tab): mark offline and cancel outgoing requests
  const leaveRef = useRef({ cancelOutgoingRequestsOnLeave, untrackPresence, isInQueue });
  leaveRef.current = { cancelOutgoingRequestsOnLeave, untrackPresence, isInQueue };
  useEffect(() => {
    return () => {
      const { isInQueue: wasInQueue, cancelOutgoingRequestsOnLeave: cancel, untrackPresence: untrack } = leaveRef.current;
      if (wasInQueue) {
        cancel();
        untrack();
      }
    };
  }, []);

  const handleSendRequest = async (toUserId: string) => {
    return await sendRequest(toUserId, profile?.city || undefined, profile?.state || undefined);
  };

  const handleAcceptRequest = async (requestId: string) => {
    const success = await acceptRequest(requestId);
    if (success) {
      navigate(`/waiting-room?requestId=${requestId}&queue=local`);
    }
  };

  if (isLoading) {
    return (
      <div className="screen-container">
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-pulse text-muted-foreground">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Header: TLKD in line with title */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <span className="app-name flex-shrink-0">TLKD</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={async () => {
                if (isInQueue) await handleLeaveQueue();
                navigate("/main-menu");
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-2xl font-bold font-display text-foreground">
              Local Queue
            </h1>
          </div>
        </div>

        {/* Location Edit Mode */}
        {showLocationEdit && (
          <Card className="mb-6 animate-fade-in">
            <CardContent className="pt-6">
              <LocationSelector
                city={profile?.city || ""}
                state={profile?.state || ""}
                onSave={handleSaveLocation}
                isLoading={isSaving}
              />
              {profile?.city && profile?.state && (
                <Button
                  variant="ghost"
                  className="w-full mt-2"
                  onClick={() => setShowLocationEdit(false)}
                >
                  Cancel
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Queue Content */}
        {profile?.city && profile?.state && !showLocationEdit && (
          <div className="flex-1 flex flex-col animate-fade-in">
            {/* Location Display */}
            <div className="flex items-center justify-between mb-4 p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">
                  {profile.city}, {profile.state}
                </span>
              </div>
              {isInQueue && (
                <div className="flex items-center gap-1.5">
                  <Radio className="w-3 h-3 text-primary animate-pulse" />
                  <span className="text-xs text-primary font-medium">Online</span>
                </div>
              )}
            </div>

            {/* Browse and Requests - auto online when you have location */}
            <>
              {/* Tabs for Browse and Requests */}
              <Tabs value={activeTab} onValueChange={handleTabChange} className="flex-1 flex flex-col relative">
                {/* Accepted Request Banner - someone accepted our request, we can join */}
                {acceptedOutgoingRequest && (
                  <AcceptedRequestBanner
                    accepterName={acceptedOutgoingRequest.profile?.first_name || "Someone"}
                    accepterPhotoUrl={acceptedOutgoingRequest.accepter_photo_url}
                    requestId={acceptedOutgoingRequest.id}
                    queueType="local"
                    onJoinCall={joinAcceptedCall}
                    onDecline={async (id) => {
                      await cancelRequestById(id);
                      toast({
                        title: "Call declined",
                        description: "The other person has been returned to the queue.",
                      });
                    }}
                    loading={requestLoading}
                  />
                )}
                {/* New Request Banner - only show when on browse tab */}
                {activeTab === "browse" && (
                  <NewRequestBanner
                    requestCount={incomingRequests.length}
                    previousCount={previousRequestCount}
                    queueType="local"
                    onViewRequests={handleViewRequests}
                    newestRequestProfile={newestRequest?.profile}
                  />
                )}
                
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="browse" className="gap-2">
                    <Users className="w-4 h-4" />
                    Browse
                  </TabsTrigger>
                  <TabsTrigger value="requests" className="gap-2 relative">
                    <Inbox className="w-4 h-4" />
                    Requests
                    {incomingRequests.length > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center">
                        {incomingRequests.length}
                      </span>
                    )}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="browse" className="flex-1 flex flex-col mt-0">
                  <ProfileBrowser
                    users={sortedOnlineUsers}
                    city={profile.city}
                    state={profile.state}
                    currentUserId={profile.user_id}
                    onSendRequest={handleSendRequest}
                    loading={requestLoading}
                    queueType="local"
                    onUserBlocked={handleUserBlocked}
                  />
                </TabsContent>

                  <TabsContent value="requests" className="flex-1 flex flex-col min-h-0 mt-0 overflow-hidden">
                    <div className="flex-1 min-h-0 overflow-y-auto">
                      <RequestsList
                        requests={incomingRequests}
                        onAccept={handleAcceptRequest}
                        onIgnore={ignoreRequest}
                        loading={requestLoading}
                        emptyMessage={`No requests from ${profile.city}`}
                      />
                    </div>
                  </TabsContent>
                </Tabs>

                {/* Leave Queue Button */}
                <div className="mt-6 pt-4 border-t border-border">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleLeaveQueue}
                  >
                    Go Offline
                  </Button>
                </div>
              </>
          </div>
        )}
      </div>
    </div>
  );
};

export default LocalQueue;
