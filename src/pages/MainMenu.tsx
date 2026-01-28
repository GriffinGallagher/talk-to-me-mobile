import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { LogOut, User, Settings, Video } from "lucide-react";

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

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold font-display text-foreground">
            Talk To Me
          </h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            className="text-muted-foreground hover:text-foreground"
          >
            <LogOut className="w-5 h-5" />
          </Button>
        </div>

        {/* Welcome */}
        <div className="card-elevated p-6 mb-6 animate-fade-in">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center">
              <User className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Hey, {profile?.first_name}!
              </h2>
              <p className="text-muted-foreground text-sm">
                Ready to connect?
              </p>
            </div>
          </div>
        </div>

        {/* Main Menu Placeholder */}
        <div className="flex-1 flex flex-col items-center justify-center text-center animate-slide-up">
          <div className="w-24 h-24 bg-secondary rounded-full flex items-center justify-center mb-6">
            <Video className="w-12 h-12 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">
            Main Menu
          </h3>
          <p className="text-muted-foreground max-w-xs">
            Video calling features will appear here.
          </p>
        </div>

        {/* Bottom placeholder */}
        <div className="mt-auto pt-6">
          <div className="flex justify-center gap-8 text-muted-foreground">
            <button className="flex flex-col items-center gap-1">
              <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center">
                <Video className="w-5 h-5" />
              </div>
              <span className="text-xs">Calls</span>
            </button>
            <button className="flex flex-col items-center gap-1">
              <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <span className="text-xs">Profile</span>
            </button>
            <button className="flex flex-col items-center gap-1">
              <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center">
                <Settings className="w-5 h-5" />
              </div>
              <span className="text-xs">Settings</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainMenu;
