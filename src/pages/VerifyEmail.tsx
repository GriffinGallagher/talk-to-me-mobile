import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Mail, RefreshCw, CheckCircle } from "lucide-react";

const VerifyEmail = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [resending, setResending] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkEmailVerification = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        setEmail(session.user.email || null);
        
        // Check if email is already confirmed
        if (session.user.email_confirmed_at) {
          // Update profile
          await supabase
            .from("profiles")
            .update({ email_verified: true })
            .eq("user_id", session.user.id);
          
          navigate("/profile-setup");
          return;
        }
      }
      setChecking(false);
    };

    checkEmailVerification();

    // Listen for auth state changes (email confirmation)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === "SIGNED_IN" && session?.user?.email_confirmed_at) {
          // Update profile
          await supabase
            .from("profiles")
            .update({ email_verified: true })
            .eq("user_id", session.user.id);
          
          toast({
            title: "Email verified!",
            description: "Let's set up your profile!",
          });
          navigate("/profile-setup");
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate, toast]);

  const handleResend = async () => {
    setResending(true);

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email || "",
        options: {
          emailRedirectTo: `${window.location.origin}/verify-email`,
        },
      });

      if (error) throw error;

      toast({
        title: "Email resent!",
        description: "Check your inbox for the verification link.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to resend email.",
        variant: "destructive",
      });
    } finally {
      setResending(false);
    }
  };

  const handleCheckStatus = async () => {
    setChecking(true);
    
    try {
      const { data: { session }, error } = await supabase.auth.refreshSession();
      
      if (error) throw error;
      
      if (session?.user?.email_confirmed_at) {
        await supabase
          .from("profiles")
          .update({ email_verified: true })
          .eq("user_id", session.user.id);
        
        toast({
          title: "Email verified!",
          description: "Let's set up your profile!",
        });
        navigate("/profile-setup");
      } else {
        toast({
          title: "Not verified yet",
          description: "Please check your email and click the verification link.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to check status.",
        variant: "destructive",
      });
    } finally {
      setChecking(false);
    }
  };

  const maskedEmail = email
    ? `${email.slice(0, 3)}***@${email.split("@")[1]}`
    : "";

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-accent" />
          </div>
          <h1 className="text-3xl font-bold font-display text-foreground mb-2">
            Verify Your Email
          </h1>
          <p className="text-muted-foreground">
            We sent a verification link to<br />
            <span className="text-foreground font-medium">{maskedEmail}</span>
          </p>
        </div>

        {/* Instructions Card */}
        <div className="card-elevated p-6 mb-6 animate-slide-up">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-medium text-primary">1</span>
              </div>
              <p className="text-muted-foreground">
                Open the email we just sent you
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-sm font-medium text-primary">2</span>
              </div>
              <p className="text-muted-foreground">
                Click the verification link inside
              </p>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <CheckCircle className="w-4 h-4 text-accent" />
              </div>
              <p className="text-muted-foreground">
                Come back here and tap "I've Verified"
              </p>
            </div>
          </div>
        </div>

        {/* Check Status Button */}
        <Button
          onClick={handleCheckStatus}
          className="w-full h-14 text-lg btn-primary-gradient rounded-xl mb-4"
          disabled={checking}
        >
          {checking ? (
            <span className="animate-pulse">Checking...</span>
          ) : (
            "I've Verified My Email"
          )}
        </Button>

        {/* Resend Link */}
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="flex items-center justify-center gap-2 text-muted-foreground hover:text-primary transition-colors mx-auto"
        >
          <RefreshCw className={`w-4 h-4 ${resending ? "animate-spin" : ""}`} />
          {resending ? "Sending..." : "Resend verification email"}
        </button>

        {/* Help Text */}
        <p className="text-center text-sm text-muted-foreground mt-8">
          Check your spam folder if you don't see the email
        </p>
      </div>
    </div>
  );
};

export default VerifyEmail;
