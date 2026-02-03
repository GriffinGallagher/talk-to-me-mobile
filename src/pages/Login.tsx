import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Phone, ArrowRight } from "lucide-react";

const skipVerification = import.meta.env.VITE_SKIP_PHONE_VERIFICATION === "true";

const Login = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [code, setCode] = useState("");
  const [devPassword, setDevPassword] = useState("");
  const [devLoading, setDevLoading] = useState(false);

  const formatPhoneNumber = (phone: string): string => {
    const cleaned = phone.replace(/[^\d+]/g, "");
    if (!cleaned.startsWith("+")) {
      return `+1${cleaned}`;
    }
    return cleaned;
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const formattedPhone = formatPhoneNumber(phoneNumber);
    
    if (formattedPhone.length < 10) {
      toast({
        title: "Invalid phone number",
        description: "Please enter a valid phone number.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Check if user exists with this phone number (RPC bypasses RLS so anonymous login can look up)
      const { data: userId, error: lookupError } = await supabase.rpc("get_user_id_by_phone", {
        phone_number: formattedPhone,
      });

      if (lookupError || userId == null) {
        toast({
          title: "Account not found",
          description: "No account exists with this phone number. Please sign up.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Send verification code
      const response = await supabase.functions.invoke("twilio-send-code", {
        body: { phoneNumber: formattedPhone },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      sessionStorage.setItem("loginPhone", formattedPhone);
      
      toast({
        title: "Code sent!",
        description: "Check your phone for the verification code.",
      });

      setStep("code");
    } catch (error: any) {
      console.error("Login error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to send code. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDevLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const formattedPhone = formatPhoneNumber(phoneNumber);
    if (formattedPhone.length < 10 || !devPassword.trim()) {
      toast({
        title: "Invalid input",
        description: "Enter phone and password.",
        variant: "destructive",
      });
      return;
    }
    setDevLoading(true);
    try {
      const digits = formattedPhone.replace(/\D/g, "");
      const pseudoEmail = `p${digits}@phone.talktome.app`;
      const { error } = await supabase.auth.signInWithPassword({
        email: pseudoEmail,
        password: devPassword,
      });
      if (error) throw error;
      toast({ title: "Logged in (dev)", description: "Welcome back!" });
      navigate("/main-menu");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Login failed.";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setDevLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (code.length !== 6) {
      toast({
        title: "Invalid code",
        description: "Please enter the 6-digit code.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const storedPhone = sessionStorage.getItem("loginPhone");
      if (!storedPhone) {
        throw new Error("Session expired. Please try again.");
      }

      // Verify the code
      const verifyResponse = await supabase.functions.invoke("twilio-verify-code", {
        body: { phoneNumber: storedPhone, code },
      });

      if (verifyResponse.error || !verifyResponse.data?.valid) {
        throw new Error("Invalid verification code");
      }

      // Resolve user_id by phone (RPC bypasses RLS so anonymous user can proceed after OTP)
      const { data: userId, error: lookupError } = await supabase.rpc("get_user_id_by_phone", {
        phone_number: storedPhone,
      });

      if (lookupError || userId == null) {
        throw new Error("Account not found");
      }

      // Sign in with phone-based OTP through our edge function
      const loginResponse = await supabase.functions.invoke("phone-login", {
        body: { phoneNumber: storedPhone },
      });

      if (loginResponse.error) {
        throw new Error(loginResponse.error.message);
      }

      const { token } = loginResponse.data;
      
      // Sign in with the token
      const { error: signInError } = await supabase.auth.setSession({
        access_token: token.access_token,
        refresh_token: token.refresh_token,
      });

      if (signInError) throw signInError;

      sessionStorage.removeItem("loginPhone");

      toast({
        title: "Welcome back!",
        description: "You've successfully logged in.",
      });

      navigate("/main-menu");
    } catch (error: any) {
      console.error("Verification error:", error);
      toast({
        title: "Error",
        description: error.message || "Invalid code. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {/* Logo at top of page */}
        <div className="pt-6 pb-2 animate-fade-in">
          <h1 className="text-2xl font-bold font-display text-foreground">
            <span className="app-name">TLKD</span>
          </h1>
        </div>
        {/* Title and form */}
        <div className="flex-1 flex flex-col justify-center">
          <div className="flex flex-col items-center text-center mb-8 animate-fade-in">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Phone className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-3xl font-bold font-display text-foreground mb-2">
              {step === "phone" ? "Welcome Back" : "Enter Code"}
            </h2>
            <p className="text-muted-foreground">
              {step === "phone"
                ? "Log in with your phone number"
                : "Enter the 6-digit code we sent you"}
            </p>
          </div>

        {/* Dev: phone + password login (no OTP) - avoids Twilio rate limits */}
        {skipVerification && (
          <form
            onSubmit={handleDevLogin}
            className="space-y-4 p-4 rounded-xl border border-dashed border-muted-foreground/40 mb-6 animate-slide-up"
          >
            <p className="text-sm font-medium text-muted-foreground">
              Dev: skip verification (no SMS)
            </p>
            <div className="space-y-2">
              <Label htmlFor="dev-phone">Phone</Label>
              <Input
                id="dev-phone"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="input-mobile"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dev-password">Password</Label>
              <Input
                id="dev-password"
                type="password"
                placeholder="Your password"
                value={devPassword}
                onChange={(e) => setDevPassword(e.target.value)}
                className="input-mobile"
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              disabled={devLoading}
            >
              {devLoading ? "Logging in..." : "Dev: Log in"}
            </Button>
          </form>
        )}

        {/* Form */}
        {step === "phone" ? (
          <form onSubmit={handleSendCode} className="space-y-5 animate-slide-up">
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-sm font-medium flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary" />
                Phone Number
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="input-mobile"
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full h-14 text-lg btn-primary-gradient rounded-xl"
              disabled={loading}
            >
              {loading ? (
                <span className="animate-pulse">Sending code...</span>
              ) : (
                <>
                  Send Code
                  <ArrowRight className="ml-2 w-5 h-5" />
                </>
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="space-y-5 animate-slide-up">
            <div className="space-y-2">
              <Label htmlFor="code" className="text-sm font-medium">
                Verification Code
              </Label>
              <Input
                id="code"
                type="text"
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="input-mobile text-center text-2xl tracking-widest"
                maxLength={6}
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full h-14 text-lg btn-primary-gradient rounded-xl"
              disabled={code.length !== 6 || loading}
            >
              {loading ? (
                <span className="animate-pulse">Verifying...</span>
              ) : (
                "Log In"
              )}
            </Button>

            <button
              type="button"
              onClick={() => setStep("phone")}
              className="text-muted-foreground hover:text-primary transition-colors mx-auto block"
            >
              Use a different number
            </button>
          </form>
        )}

        {/* Sign Up Link */}
        <p className="text-center mt-6 text-muted-foreground">
          Don't have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/signup")}
            className="text-primary font-medium hover:underline"
          >
            Sign up
          </button>
        </p>

        {/* Legal Links */}
        <p className="text-center mt-3 text-xs text-muted-foreground">
          <button
            type="button"
            onClick={() => navigate("/terms")}
            className="text-primary/80 hover:underline"
          >
            Terms of Service
          </button>
          {" · "}
          <button
            type="button"
            onClick={() => navigate("/privacy")}
            className="text-primary/80 hover:underline"
          >
            Privacy Policy
          </button>
        </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
