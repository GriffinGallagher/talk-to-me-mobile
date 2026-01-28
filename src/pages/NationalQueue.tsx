import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Globe, Radio, Users, Inbox } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { ProfileBrowser } from "@/components/ProfileBrowser";
import { RequestsList } from "@/components/RequestsList";
import { NewRequestBanner } from "@/components/NewRequestBanner";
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
}

interface OnlineUser {
  id: string;
  user_id: string;
  first_name: string;
  age: number;
  gender: string | null;
  city: string;
  state: string;
}

const NationalQueue = () => {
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

  // Filter out blocked users from the online users list
  const filteredOnlineUsers = onlineUsers.filter(
    (user) => !blockedUserIds.includes(user.user_id)
  );

  const handleUserBlocked = (blockedUserId: string) => {
    setBlockedUserIds((prev) => [...prev, blockedUserId]);
  };

  const { 
    incomingRequests, 
    loading: requestLoading, 
    previousRequestCount,
    newestRequest,
    updatePreviousCount,
    sendRequest, 
    acceptRequest, 
    ignoreRequest 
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
          .select("id, user_id, first_name, age, gender, city, state")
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

  const handleEnterQueue = async () => {
    if (!profile) return;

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
          });
          
          setIsInQueue(true);
          toast({
            title: "You're online!",
            description: "You're now visible to everyone nationwide",
          });
        }
      });

    setChannel(newChannel);
  };

  const handleLeaveQueue = async () => {
    if (channel) {
      await channel.untrack();
      channel.unsubscribe();
      setChannel(null);
    }
    setIsInQueue(false);
    setOnlineUsers([]);
    toast({
      title: "You're offline",
      description: "You're no longer visible to others",
    });
  };

  const handleSendRequest = async (toUserId: string) => {
    return await sendRequest(toUserId);
  };

  const handleAcceptRequest = async (requestId: string) => {
    console.log("NationalQueue: Accepting request", requestId);
    const success = await acceptRequest(requestId);
    console.log("NationalQueue: Accept result", success);
    if (success) {
      // Navigate to countdown screen before video call
      console.log("NationalQueue: Navigating to countdown for request", requestId);
      navigate(`/call-countdown?requestId=${requestId}&queue=national`);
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
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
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

        {/* Queue Content */}
        <div className="flex-1 flex flex-col animate-fade-in">
          {!isInQueue ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <div className="w-24 h-24 bg-accent/10 rounded-full flex items-center justify-center mb-6">
                <Globe className="w-12 h-12 text-accent" />
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-2">
                Go Nationwide
              </h2>
              <p className="text-muted-foreground max-w-xs mb-8">
                Connect with people from all across the country.
              </p>
              <Button size="lg" onClick={handleEnterQueue} className="px-8">
                Go Online
              </Button>
            </div>
          ) : (
            <>
              {/* Tabs for Browse and Requests */}
              <Tabs value={activeTab} onValueChange={handleTabChange} className="flex-1 flex flex-col relative">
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
                    users={filteredOnlineUsers}
                    city="Nationwide"
                    state="US"
                    currentUserId={profile?.user_id || null}
                    onSendRequest={handleSendRequest}
                    loading={requestLoading}
                    queueType="national"
                    onUserBlocked={handleUserBlocked}
                  />
                </TabsContent>

                <TabsContent value="requests" className="flex-1 mt-0">
                  <RequestsList
                    requests={incomingRequests}
                    onAccept={handleAcceptRequest}
                    onIgnore={ignoreRequest}
                    loading={requestLoading}
                    emptyMessage="No nationwide requests"
                  />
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
          )}
        </div>
      </div>
    </div>
  );
};

export default NationalQueue;
