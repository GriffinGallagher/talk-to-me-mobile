import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, GraduationCap, Radio, Users, Inbox } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { ProfileBrowser } from "@/components/ProfileBrowser";
import { RequestsList } from "@/components/RequestsList";
import { NewRequestBanner } from "@/components/NewRequestBanner";
import { AcceptedRequestBanner } from "@/components/AcceptedRequestBanner";
import { UniversitySelector } from "@/components/UniversitySelector";
import { useUniversityPresence } from "@/hooks/useUniversityPresence";
import { useCallRequests } from "@/hooks/useCallRequests";

interface Profile {
  id: string;
  user_id: string;
  first_name: string;
  age: number;
  gender: string | null;
  city: string | null;
  state: string | null;
  university_id: string | null;
  age_preference_min: number | null;
  age_preference_max: number | null;
  face_verified?: boolean;
}

interface University {
  id: string;
  name: string;
  state_code: string | null;
  logo_url: string | null;
}

interface OnlineUser {
  id: string;
  user_id: string;
  first_name: string;
  age: number;
  gender: string | null;
  city: string;
  state: string;
  face_verified?: boolean;
}

const UniversityQueue = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [university, setUniversity] = useState<University | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showUniversityEdit, setShowUniversityEdit] = useState(false);
  const [isInQueue, setIsInQueue] = useState(false);
  const [activeTab, setActiveTab] = useState("browse");
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [allowedBrowsableUserIds, setAllowedBrowsableUserIds] = useState<string[]>([]);
  const [failedLogoUrls, setFailedLogoUrls] = useState<Set<string>>(new Set());

  const showUniversityLogo = (logoUrl: string | null) =>
    logoUrl != null && logoUrl !== "" && !failedLogoUrls.has(logoUrl);

  const handleUniversityLogoError = (url: string) => {
    setFailedLogoUrls((prev) => new Set(prev).add(url));
  };

  const { onlineUsers, isOnline, trackPresence, untrackPresence } = useUniversityPresence(
    profile?.university_id || null,
    profile?.user_id || null
  );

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

  const filteredOnlineUsers = onlineUsers.filter(
    (u) =>
      !blockedUserIds.includes(u.user_id) &&
      allowedBrowsableUserIds.includes(u.user_id)
  );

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
    queueType: "university",
    universityId: profile?.university_id,
  });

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
        const { data: profileData, error } = await supabase
          .from("profiles")
          .select("id, user_id, first_name, age, gender, city, state, university_id, age_preference_min, age_preference_max, face_verified")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;

        if (profileData) {
          setProfile(profileData as Profile);
          if (!profileData.university_id) {
            setShowUniversityEdit(true);
          } else {
            const { data: uni } = await supabase
              .from("universities")
              .select("id, name, state_code, logo_url")
              .eq("id", profileData.university_id)
              .maybeSingle();
            setUniversity(uni as University | null);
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

  // Mark as "in queue" when profile has university
  useEffect(() => {
    if (!profile || !profile.university_id || isInQueue) return;
    setIsInQueue(true);
  }, [profile?.id, profile?.university_id, isInQueue]);

  // Track presence only after channel is subscribed (so others see us) - same pattern as LocalQueue
  useEffect(() => {
    if (!isInQueue || !isOnline || !profile?.university_id) return;
    trackPresence({
      id: profile.id,
      user_id: profile.user_id,
      first_name: profile.first_name,
      age: profile.age,
      gender: profile.gender,
      city: profile.city || "Unknown",
      state: profile.state || "US",
      face_verified: profile.face_verified,
    });
  }, [isInQueue, isOnline, profile?.id, profile?.user_id, profile?.first_name, profile?.age, profile?.gender, profile?.city, profile?.state, profile?.university_id, profile?.face_verified, trackPresence]);

  useEffect(() => {
    if (profile?.university_id && !showUniversityEdit) {
      supabase
        .from("universities")
        .select("id, name, state_code, logo_url")
        .eq("id", profile.university_id)
        .maybeSingle()
        .then(({ data }) => setUniversity(data as University | null));
    }
  }, [profile?.university_id, showUniversityEdit]);

  const handleSaveUniversity = async (universityId: string | null, u: University | null) => {
    if (!profile) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ university_id: universityId })
        .eq("user_id", profile.user_id);

      if (error) throw error;

      setProfile({ ...profile, university_id: universityId });
      setUniversity(u);
      setShowUniversityEdit(false);
      if (u) {
        toast({
          title: "University saved",
          description: `Your university is set to ${u.name}`,
        });
      } else {
        toast({
          title: "University removed",
          description: "University has been removed from your profile.",
        });
      }
    } catch (error) {
      console.error("Error saving university:", error);
      toast({
        title: "Error",
        description: "Failed to update university",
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

  // On unmount (navigate away or close tab): mark offline and cancel outgoing requests - same as LocalQueue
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
    return await sendRequest(toUserId);
  };

  const handleAcceptRequest = async (requestId: string) => {
    const success = await acceptRequest(requestId);
    if (success) {
      navigate(`/waiting-room?requestId=${requestId}&queue=university`);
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
              onClick={() => {
                if (isInQueue) handleLeaveQueue();
                navigate("/main-menu");
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-2xl font-bold font-display text-foreground">
              University Queue
            </h1>
          </div>
        </div>

        {showUniversityEdit && (
          <Card className="mb-6 animate-fade-in">
            <CardContent className="pt-6">
              <UniversitySelector
                universityId={profile?.university_id || null}
                onSave={handleSaveUniversity}
                isLoading={isSaving}
              />
              {profile?.university_id && (
                <Button
                  variant="ghost"
                  className="w-full mt-2"
                  onClick={() => setShowUniversityEdit(false)}
                >
                  Cancel
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {profile?.university_id && !showUniversityEdit && (
          <div className="flex-1 flex flex-col animate-fade-in">
            <div className="flex items-center justify-between mb-4 p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-2">
                {showUniversityLogo(university?.logo_url ?? null) ? (
                  <img
                    src={university!.logo_url!}
                    alt=""
                    className="w-6 h-6 rounded object-contain"
                    onError={() => handleUniversityLogoError(university!.logo_url!)}
                  />
                ) : (
                  <GraduationCap className="w-5 h-5 text-primary" />
                )}
                <span className="text-sm font-medium truncate">
                  {university?.name || "Your university"}
                </span>
              </div>
              {isInQueue && (
                <div className="flex items-center gap-1.5">
                  <Radio className="w-3 h-3 text-primary animate-pulse" />
                  <span className="text-xs text-primary font-medium">Online</span>
                </div>
              )}
            </div>

            <>
                <Tabs value={activeTab} onValueChange={handleTabChange} className="flex-1 flex flex-col relative">
                  {acceptedOutgoingRequest && (
                    <AcceptedRequestBanner
                      accepterName={acceptedOutgoingRequest.profile?.first_name || "Someone"}
                      accepterPhotoUrl={acceptedOutgoingRequest.accepter_photo_url}
                      requestId={acceptedOutgoingRequest.id}
                      queueType="university"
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
                  {activeTab === "browse" && (
                    <NewRequestBanner
                      requestCount={incomingRequests.length}
                      previousCount={previousRequestCount}
                      queueType="university"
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
                      city={university?.name || "University"}
                      state={university?.state_code || ""}
                      currentUserId={profile.user_id}
                      onSendRequest={handleSendRequest}
                      loading={requestLoading}
                      queueType="university"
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
                        emptyMessage={`No requests from ${university?.name || "your university"}`}
                      />
                    </div>
                  </TabsContent>
                </Tabs>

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

export default UniversityQueue;
