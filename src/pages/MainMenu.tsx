import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useCallRequests } from "@/hooks/useCallRequests";
import { useLikesCount } from "@/hooks/useLikesCount";
import { useMediaPermissions } from "@/hooks/useMediaPermissions";
import { supabase } from "@/integrations/supabase/client";
import { AcceptedRequestBanner } from "@/components/AcceptedRequestBanner";
import { LocationSelector } from "@/components/LocationSelector";
import { UniversitySelector, type University } from "@/components/UniversitySelector";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getUniversityLogoUrl } from "@/data/universityLogos";
import { LogOut, MapPin, Globe, GraduationCap, Heart, ChevronRight, Settings, Pencil } from "lucide-react";

interface Profile {
  first_name: string;
  university_id: string | null;
  city: string | null;
  state: string | null;
}


const MainMenu = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [university, setUniversity] = useState<University | null>(null);
  const [loading, setLoading] = useState(true);
  const [universityLogoFailed, setUniversityLogoFailed] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [isSavingLocation, setIsSavingLocation] = useState(false);
  const [universitySheetOpen, setUniversitySheetOpen] = useState(false);
  const [isSavingUniversity, setIsSavingUniversity] = useState(false);

  const { acceptedOutgoingRequest: acceptedLocal, joinAcceptedCall: joinLocal, cancelRequestById: cancelRequestByIdLocal, loading: requestLoadingLocal } =
    useCallRequests(user?.id || null, { queueType: "local", city: profile?.city, state: profile?.state });
  const { acceptedOutgoingRequest: acceptedUniversity, joinAcceptedCall: joinUniversity, cancelRequestById: cancelRequestByIdUniversity, loading: requestLoadingUniversity } =
    useCallRequests(user?.id || null, { queueType: "university", universityId: profile?.university_id ?? null });

  const acceptedOutgoingRequest = acceptedLocal ?? acceptedUniversity ?? null;
  const joinAcceptedCall = acceptedLocal ? joinLocal : joinUniversity;
  const cancelRequestById = acceptedLocal ? cancelRequestByIdLocal : cancelRequestByIdUniversity;
  const requestLoading = requestLoadingLocal || requestLoadingUniversity;

  const likesCount = useLikesCount(user?.id ?? null);
  const { request: requestMediaPermissions } = useMediaPermissions();

  // Request camera and microphone when user lands on main menu (after signup or login).
  // If already granted, resolves without a prompt; otherwise the browser asks.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    requestMediaPermissions().then((result) => {
      if (cancelled) return;
      if (!result.granted && result.error) {
        toast({
          title: "Camera & microphone",
          description:
            "Allow access in your browser settings to make video calls.",
          variant: "destructive",
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id]); // Only run when user is set (e.g. after login or first load after signup)

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("first_name, university_id, city, state")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Profile fetch error:", error);
      } else if (profileData) {
        setProfile({
          first_name: profileData.first_name,
          university_id: profileData.university_id ?? null,
          city: profileData.city ?? null,
          state: profileData.state ?? null,
        });
        if (profileData.university_id) {
          const { data: uni } = await supabase
            .from("universities")
            .select("id, name, state_code, logo_url")
            .eq("id", profileData.university_id)
            .maybeSingle();
          setUniversity(uni as University | null);
        } else {
          setUniversity(null);
        }
      }

      setLoading(false);
    };

    fetchProfile();
  }, [user]);

  useEffect(() => {
    setUniversityLogoFailed(false);
  }, [university?.id, university?.logo_url]);

  const handleSaveLocation = async (city: string, state: string) => {
    if (!user) return;
    const wasFirstTime = !profile?.city || !profile?.state;
    setIsSavingLocation(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ city, state })
        .eq("user_id", user.id);

      if (error) throw error;

      setProfile((prev) => (prev ? { ...prev, city, state } : null));
      setLocationSheetOpen(false);
      toast({
        title: "Location saved",
        description: `Your location is set to ${city}, ${state}`,
      });
      if (wasFirstTime) {
        navigate("/local-queue");
      }
    } catch (error: any) {
      console.error("Error saving location:", error);
      toast({
        title: "Error",
        description: "Failed to save location",
        variant: "destructive",
      });
    } finally {
      setIsSavingLocation(false);
    }
  };

  const handleDateLocallyClick = () => {
    const hasLocation = !!(profile?.city && profile?.state);
    if (hasLocation) {
      navigate("/local-queue");
    } else {
      setLocationSheetOpen(true);
    }
  };

  const handleSaveUniversity = async (universityId: string | null, u: University | null) => {
    if (!user) return;
    const wasFirstTime = !profile?.university_id;
    setIsSavingUniversity(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ university_id: universityId })
        .eq("user_id", user.id);

      if (error) throw error;

      setProfile((prev) => (prev ? { ...prev, university_id: universityId } : null));
      setUniversity(u);
      setUniversitySheetOpen(false);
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
      if (wasFirstTime && u) {
        navigate("/university-queue");
      }
    } catch (error: any) {
      console.error("Error saving university:", error);
      toast({
        title: "Error",
        description: "Failed to update university",
        variant: "destructive",
      });
    } finally {
      setIsSavingUniversity(false);
    }
  };

  const handleDateAtUniversityClick = () => {
    const hasUniversity = !!(profile?.university_id && university);
    if (hasUniversity) {
      navigate("/university-queue");
    } else {
      setUniversitySheetOpen(true);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      toast({
        title: "Logged out",
        description: "You've been successfully logged out.",
      });
      navigate("/login");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to log out.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="screen-container items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const hasLocation = !!(profile?.city && profile?.state);
  const localDescription = hasLocation
    ? `Meet people in ${profile?.city}, ${profile?.state}`
    : "Set your location to get started";

  const hasUniversity = !!(profile?.university_id && university);
  const universityDescription = hasUniversity
    ? `Meet people at ${university?.name}`
    : "Set your university to get started";

  const menuItems = [
    {
      title: "Date Nationally",
      description: "Meet people across the country",
      icon: Globe,
      route: "/national-queue",
      color: "text-accent",
      bgColor: "bg-accent/10",
      universityLogoUrl: null as string | null,
    },
    {
      title: "Likes",
      description: "See who's interested in you",
      icon: Heart,
      route: "/view-likes",
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      universityLogoUrl: null as string | null,
    },
  ];

  return (
    <div className="screen-container relative">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {acceptedOutgoingRequest && (
          <AcceptedRequestBanner
            accepterName={acceptedOutgoingRequest.profile?.first_name || "Someone"}
            accepterPhotoUrl={acceptedOutgoingRequest.accepter_photo_url}
            requestId={acceptedOutgoingRequest.id}
            queueType={acceptedOutgoingRequest.queue_type as "local" | "national" | "university"}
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
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold font-display text-foreground">
              <span className="app-name">TLKD</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              Hey, {profile?.first_name}!
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigate("/settings")}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Settings className="w-5 h-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Settings and profile
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                Log out
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Menu Options */}
        <div className="space-y-4 animate-fade-in">
          {/* Date Locally - with inline location update */}
          <Sheet open={locationSheetOpen} onOpenChange={setLocationSheetOpen}>
            <button
              onClick={handleDateLocallyClick}
              className="w-full card-elevated p-5 flex items-center gap-4 hover:scale-[1.02] transition-transform active:scale-[0.98]"
            >
              <div className="relative w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-visible">
                <MapPin className="w-7 h-7 text-primary" />
              </div>
              <div className="flex-1 text-left min-w-0">
                <h3 className="text-lg font-semibold text-foreground">Date Locally</h3>
                <p className="text-sm text-muted-foreground">
                  {hasLocation ? (
                    <>
                      Meet people in{" "}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLocationSheetOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-orange-500 hover:text-orange-600 dark:text-orange-400 dark:hover:text-orange-300 font-medium transition-colors"
                      >
                        {profile?.city}, {profile?.state}
                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </>
                  ) : (
                    localDescription
                  )}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
            </button>
            <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>{hasLocation ? "Update your location" : "Set your location"}</SheetTitle>
              </SheetHeader>
              <div className="mt-4">
                <LocationSelector
                  city={profile?.city || ""}
                  state={profile?.state || ""}
                  onSave={handleSaveLocation}
                  isLoading={isSavingLocation}
                />
              </div>
            </SheetContent>
          </Sheet>

          {/* Date at University - with inline university update */}
          <Sheet open={universitySheetOpen} onOpenChange={setUniversitySheetOpen}>
            <button
              onClick={handleDateAtUniversityClick}
              className="w-full card-elevated p-5 flex items-center gap-4 hover:scale-[1.02] transition-transform active:scale-[0.98]"
            >
              <div className="relative w-14 h-14 bg-amber-500/10 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-visible">
                {getUniversityLogoUrl(university?.name, university?.logo_url) && !universityLogoFailed ? (
                  <img
                    src={getUniversityLogoUrl(university?.name, university?.logo_url)!}
                    alt=""
                    className="w-full h-full min-w-0 min-h-0 object-contain"
                    onError={() => setUniversityLogoFailed(true)}
                  />
                ) : (
                  <GraduationCap className="w-12 h-12 text-amber-600 dark:text-amber-400" />
                )}
              </div>
              <div className="flex-1 text-left min-w-0">
                <h3 className="text-lg font-semibold text-foreground">
                  {university ? `Date at ${university.name}` : "Date at your University"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {hasUniversity ? (
                    <>
                      Meet people at{" "}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setUniversitySheetOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-orange-500 hover:text-orange-600 dark:text-orange-400 dark:hover:text-orange-300 font-medium transition-colors"
                      >
                        {university?.name}
                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </>
                  ) : (
                    universityDescription
                  )}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
            </button>
            <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>{hasUniversity ? "Update your university" : "Set your university"}</SheetTitle>
              </SheetHeader>
              <div className="mt-4">
                <UniversitySelector
                  universityId={profile?.university_id ?? null}
                  onSave={handleSaveUniversity}
                  isLoading={isSavingUniversity}
                />
              </div>
            </SheetContent>
          </Sheet>

          {menuItems.map((item) => (
            <button
              key={item.route}
              onClick={() => navigate(item.route)}
              className="w-full card-elevated p-5 flex items-center gap-4 hover:scale-[1.02] transition-transform active:scale-[0.98]"
            >
              <div className={`relative w-14 h-14 ${item.bgColor} rounded-2xl flex items-center justify-center flex-shrink-0 overflow-visible`}>
                  {item.route === "/view-likes" && (
                    <span
                      className="absolute -top-0.5 -left-0.5 min-w-[1.5rem] h-6 px-1.5 flex items-center justify-center rounded-full bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300 text-sm font-bold"
                      aria-label={`${likesCount} likes`}
                    >
                      {likesCount}
                    </span>
                  )}
                  {item.universityLogoUrl && (item.route !== "/university-queue" || !universityLogoFailed) ? (
                    <img
                      src={item.universityLogoUrl}
                      alt=""
                      className={item.route === "/university-queue" ? "w-full h-full min-w-0 min-h-0 object-contain" : "w-8 h-8 object-contain"}
                      onError={item.route === "/university-queue" ? () => setUniversityLogoFailed(true) : undefined}
                    />
                  ) : (
                    <item.icon className={item.route === "/university-queue" ? `w-12 h-12 ${item.color}` : `w-7 h-7 ${item.color}`} />
                  )}
                </div>
              <div className="flex-1 text-left">
                <h3 className="text-lg font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {item.description}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          ))}
        </div>

        {/* Bottom Spacer */}
        <div className="flex-1" />
      </div>
    </div>
  );
};

export default MainMenu;
