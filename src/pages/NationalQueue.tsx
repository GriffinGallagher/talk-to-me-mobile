import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Radio, Users, Inbox } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { ProfileBrowser } from "@/components/ProfileBrowser";
import { RequestsList } from "@/components/RequestsList";
import { NewRequestBanner } from "@/components/NewRequestBanner";
import { AcceptedRequestBanner } from "@/components/AcceptedRequestBanner";
import { useCallRequests } from "@/hooks/useCallRequests";
import { RealtimeChannel } from "@supabase/supabase-js";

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

export default function NationalQueue() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInQueue, setIsInQueue] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const [activeTab, setActiveTab] = useState("browse");
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  // Backend-authoritative: user_ids that pass RLS (mutual age + not blocked)
  const [allowedBrowsableUserIds, setAllowedBrowsableUserIds] = useState<string[]>([]);

  // Fetch which online users we're allowed to see: RLS enforces mutual age + not blocked (nationwide)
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

  // Display list: online, not blocked, and allowed by backend (mutual age)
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
    queueType: "national",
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
    return () => {
      if (channel) {
        channel.unsubscribe();
      }
    };
  }, [channel]);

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

  // Auto-enter national queue when profile loads (no separate "Go Online" step)
  useEffect(() => {
    if (!profile?.user_id || channel) return;

    const channelName = "national-queue";
    const newChannel = supabase.channel(channelName, {
      config: {
        presence: {
          key: profile.user_id,
        },
      },
    });

    newChannel
      .on("presence", { event: "sync" }, () => {
        const presenceState = newChannel.presenceState();
        const users: OnlineUser[] = [];
        Object.entries(presenceState).forEach(([key, presences]) => {
          if (key !== profile.user_id && presences.length > 0) {
            const presence = presences[0] as unknown as OnlineUser;
            users.push(presence);
          }
        });
        setOnlineUsers(users);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await newChannel.track({
            id: profile.id,
            user_id: profile.user_id,
            first_name: profile.first_name,
            age: profile.age,
            gender: profile.gender,
            city: profile.city || "Unknown",
            state: profile.state || "US",
            face_verified: profile.face_verified,
          });
          setIsInQueue(true);
          setChannel(newChannel);
        }
      });

    setChannel(newChannel);

    return () => {
      newChannel.unsubscribe();
    };
  }, [profile?.user_id]);

  const handleLeaveQueue = async () => {
    await cancelOutgoingRequestsOnLeave();
    if (channel) {
      await channel.untrack();
      channel.unsubscribe();
      setChannel(null);
    }
    setIsInQueue(false);
    setOnlineUsers([]);
  };

  const handleSendRequest = async (toUserId: string) => {
    return await sendRequest(toUserId);
  };

  const handleAcceptRequest = async (requestId: string) => {
    const success = await acceptRequest(requestId);
    if (success) {
      navigate(`/waiting-room?requestId=${requestId}&queue=national`);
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
        <div className="flex items-center gap-4 mb-6">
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
            National Queue
          </h1>
          {isInQueue && (
            <div className="flex items-center gap-1.5 ml-auto">
              <Radio className="w-3 h-3 text-accent animate-pulse" />
              <span className="text-xs text-accent font-medium">Online</span>
            </div>
          )}
        </div>

        {/* Queue Content - Browse and Requests (auto-online when page loads) */}
        <div className="flex-1 flex flex-col animate-fade-in">
          <>
            {/* Tabs for Browse and Requests */}
            <Tabs value={activeTab} onValueChange={handleTabChange} className="flex-1 flex flex-col relative">
                {/* Accepted Request Banner - someone accepted our request, we can join */}
                {acceptedOutgoingRequest && (
                  <AcceptedRequestBanner
                    accepterName={acceptedOutgoingRequest.profile?.first_name || "Someone"}
                    accepterPhotoUrl={acceptedOutgoingRequest.accepter_photo_url}
                    requestId={acceptedOutgoingRequest.id}
                    queueType="national"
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
                    queueType="national"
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
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-accent-foreground text-xs rounded-full flex items-center justify-center">
                        {incomingRequests.length}
                      </span>
                    )}
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="browse" className="flex-1 flex flex-col mt-0">
                  <ProfileBrowser
                    users={sortedOnlineUsers}
                    city="Nationwide"
                    state="US"
                    currentUserId={profile?.user_id || null}
                    onSendRequest={handleSendRequest}
                    loading={requestLoading}
                    queueType="national"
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
                      emptyMessage="No nationwide requests"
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
      </div>
    </div>
  );
}
