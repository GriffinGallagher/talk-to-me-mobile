import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, LogOut, User } from "lucide-react";

interface Profile {
  first_name: string;
  age: number;
  phone_verified: boolean;
  email_verified: boolean;
}

const Home = () => {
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

      // Fetch profile
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("first_name, age, phone_verified, email_verified")
        .eq("user_id", session.user.id)
        .single();

      if (error) {
        console.error("Profile fetch error:", error);
      } else {
        setProfile(profileData);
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

        {/* Welcome Card */}
        <div className="card-elevated p-6 mb-6 animate-fade-in">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Welcome, {profile?.first_name}!
              </h2>
              <p className="text-muted-foreground">
                You're all set up and ready to go
              </p>
            </div>
          </div>

          {/* Verification Status */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-accent/10 rounded-xl">
              <CheckCircle className="w-5 h-5 text-accent" />
              <span className="text-foreground">Phone verified</span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-accent/10 rounded-xl">
              <CheckCircle className="w-5 h-5 text-accent" />
              <span className="text-foreground">Email verified</span>
            </div>
          </div>
        </div>

        {/* Success Message */}
        <div className="text-center animate-slide-up">
          <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-accent" />
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">
            Account Created Successfully!
          </h3>
          <p className="text-muted-foreground">
            Your account is fully verified and ready to use.
            Video calling features coming soon!
          </p>
        </div>
      </div>
    </div>
  );
};

export default Home;
