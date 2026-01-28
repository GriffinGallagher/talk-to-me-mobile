import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { LogOut, MapPin, Globe, Heart, ChevronRight, Inbox } from "lucide-react";

interface Profile {
  first_name: string;
}

const MainMenu = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/login");
        return;
      }

      // Check if profile setup is complete
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("first_name, profile_setup_complete")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("Profile fetch error:", error);
      } else if (!profileData?.profile_setup_complete) {
        navigate("/profile-setup");
        return;
      } else {
        setProfile({ first_name: profileData.first_name });
      }

      setLoading(false);
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_OUT" || !session) {
          navigate("/login");
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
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

  const menuItems = [
    {
      title: "Local Queue",
      description: "Connect with people nearby",
      icon: MapPin,
      route: "/local-queue",
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "National Queue",
      description: "Meet people across the country",
      icon: Globe,
      route: "/national-queue",
      color: "text-accent",
      bgColor: "bg-accent/10",
    },
    {
      title: "Requests",
      description: "View incoming call requests",
      icon: Inbox,
      route: "/requests",
      color: "text-secondary",
      bgColor: "bg-secondary/10",
    },
    {
      title: "Matches",
      description: "See who's interested in you",
      icon: Heart,
      route: "/view-likes",
      color: "text-destructive",
      bgColor: "bg-destructive/10",
    },
  ];

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold font-display text-foreground">
              Talk To Me
            </h1>
            <p className="text-sm text-muted-foreground">
              Hey, {profile?.first_name}!
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            className="text-muted-foreground hover:text-foreground"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </div>

        {/* Menu Options */}
        <div className="space-y-4 animate-fade-in">
          {menuItems.map((item) => (
            <button
              key={item.route}
              onClick={() => navigate(item.route)}
              className="w-full card-elevated p-5 flex items-center gap-4 hover:scale-[1.02] transition-transform active:scale-[0.98]"
            >
              <div className={`w-14 h-14 ${item.bgColor} rounded-2xl flex items-center justify-center`}>
                <item.icon className={`w-7 h-7 ${item.color}`} />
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
