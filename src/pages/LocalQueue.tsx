import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, MapPin, Radio, Settings, Users, Inbox } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { LocationSelector } from "@/components/LocationSelector";
import { ProfileBrowser } from "@/components/ProfileBrowser";
import { RequestsList } from "@/components/RequestsList";
import { NewRequestBanner } from "@/components/NewRequestBanner";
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

  const { onlineUsers, isOnline, trackPresence, untrackPresence } = useOnlinePresence(
    profile?.city || null,
    profile?.state || null,
    profile?.user_id || null
  );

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
          .select("id, user_id, first_name, age, gender, city, state")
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

  const handleEnterQueue = async () => {
    if (!profile || !profile.city || !profile.state) return;

    setIsInQueue(true);
    await trackPresence({
      id: profile.id,
      user_id: profile.user_id,
      first_name: profile.first_name,
      age: profile.age,
      gender: profile.gender,
      city: profile.city,
      state: profile.state,
    });

    toast({
      title: "You're online!",
      description: `You're now visible to others in ${profile.city}, ${profile.state}`,
    });
  };

  const handleLeaveQueue = async () => {
    await untrackPresence();
    setIsInQueue(false);
    toast({
      title: "You're offline",
      description: "You're no longer visible to others",
    });
  };

  const handleSendRequest = async (toUserId: string) => {
    return await sendRequest(toUserId, profile?.city || undefined, profile?.state || undefined);
  };

  const handleAcceptRequest = async (requestId: string) => {
    console.log("LocalQueue: Accepting request", requestId);
    const success = await acceptRequest(requestId);
    console.log("LocalQueue: Accept result", success);
    if (success) {
      // Navigate to countdown screen before video call
      console.log("LocalQueue: Navigating to countdown for request", requestId);
      navigate(`/call-countdown?requestId=${requestId}&queue=local`);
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
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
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
              Local Queue
            </h1>
          </div>
          
          {profile?.city && profile?.state && !showLocationEdit && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowLocationEdit(true)}
              className="text-muted-foreground hover:text-foreground"
            >
              <Settings className="w-5 h-5" />
            </Button>
          )}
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

            {/* Queue Actions */}
            {!isInQueue ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                  <MapPin className="w-12 h-12 text-primary" />
                </div>
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  Ready to connect?
                </h2>
                <p className="text-muted-foreground max-w-xs mb-8">
                  Go online to browse profiles and be visible to others in {profile.city}.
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
                    users={filteredOnlineUsers}
                    city={profile.city}
                    state={profile.state}
                    currentUserId={profile.user_id}
                    onSendRequest={handleSendRequest}
                    loading={requestLoading}
                    queueType="local"
                    onUserBlocked={handleUserBlocked}
                  />
                </TabsContent>

                  <TabsContent value="requests" className="flex-1 mt-0">
                    <RequestsList
                      requests={incomingRequests}
                      onAccept={handleAcceptRequest}
                      onIgnore={ignoreRequest}
                      loading={requestLoading}
                      emptyMessage={`No requests from ${profile.city}`}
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
        )}
      </div>
    </div>
  );
};

export default LocalQueue;
