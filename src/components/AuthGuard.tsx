import { ReactNode, useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

interface AuthGuardProps {
  children: ReactNode;
}

// Routes that don't require authentication
const publicRoutes = ["/signup", "/login", "/verify-phone", "/terms"];

// Routes that require profile setup to be complete
const protectedRoutes = ["/main-menu", "/local-queue", "/national-queue", "/university-queue", "/view-likes", "/waiting-room", "/call-countdown", "/video-call"];

export function AuthGuard({ children }: AuthGuardProps) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [checkingProfile, setCheckingProfile] = useState(false);
  const [profileChecked, setProfileChecked] = useState(false);

  useEffect(() => {
    const checkAuthAndProfile = async () => {
      if (loading) return;

      const currentPath = location.pathname;
      const isPublicRoute = publicRoutes.includes(currentPath);
      const isProtectedRoute = protectedRoutes.includes(currentPath);

      // If user is logged in and on a public route, redirect appropriately
      if (user && isPublicRoute) {
        setCheckingProfile(true);
        try {
          // Check if profile setup is complete
          const { data: profile } = await supabase
            .from("profiles")
            .select("profile_setup_complete")
            .eq("user_id", user.id)
            .maybeSingle();

          if (profile?.profile_setup_complete) {
            // Profile complete - go to main menu
            navigate("/main-menu", { replace: true });
          } else if (profile) {
            // Profile exists but not complete - go to profile setup
            navigate("/profile-setup", { replace: true });
          }
          // If no profile exists, let them continue (they're signing up)
        } catch (error) {
          console.error("Error checking profile:", error);
        } finally {
          setCheckingProfile(false);
          setProfileChecked(true);
        }
        return;
      }

      // If user is not logged in and trying to access protected route
      if (!user && isProtectedRoute) {
        navigate("/login", { replace: true });
        return;
      }

      // If user is logged in and accessing protected routes, verify profile
      if (user && isProtectedRoute && !profileChecked) {
        setCheckingProfile(true);
        try {
          const { data: profile } = await supabase
            .from("profiles")
            .select("profile_setup_complete")
            .eq("user_id", user.id)
            .maybeSingle();

          if (!profile?.profile_setup_complete) {
            // Profile not complete - redirect to setup
            navigate("/profile-setup", { replace: true });
          }
        } catch (error) {
          console.error("Error checking profile:", error);
        } finally {
          setCheckingProfile(false);
          setProfileChecked(true);
        }
      }
    };

    checkAuthAndProfile();
  }, [user, loading, location.pathname, navigate, profileChecked]);

  // Show loading state while checking auth
  if (loading || checkingProfile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
