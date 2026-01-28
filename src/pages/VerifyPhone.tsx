import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Phone, ArrowLeft, RefreshCw } from "lucide-react";

interface SignupData {
  firstName: string;
  age: number;
  phoneNumber: string;
  password: string;
}

const VerifyPhone = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [signupData, setSignupData] = useState<SignupData | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("signupData");
    if (!stored) {
      navigate("/signup");
      return;
    }
    setSignupData(JSON.parse(stored));
  }, [navigate]);

  const handleVerify = async () => {
    if (code.length !== 6 || !signupData) return;

    setLoading(true);

    try {
      // Verify the code with Twilio
      const verifyResponse = await supabase.functions.invoke("twilio-verify-code", {
        body: { 
          phoneNumber: signupData.phoneNumber, 
          code 
        },
      });

      if (verifyResponse.error || !verifyResponse.data?.valid) {
        throw new Error("Invalid verification code");
      }

      // Create the user account using phone number as email (auto-confirmed)
      const pseudoEmail = `${signupData.phoneNumber.replace(/\+/g, '')}@phone.talktome.app`;
      
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: pseudoEmail,
        password: signupData.password,
      });

      if (signUpError) throw signUpError;

      if (authData.user) {
        // Create the profile
        const { error: profileError } = await supabase.from("profiles").insert({
          user_id: authData.user.id,
          first_name: signupData.firstName,
          age: signupData.age,
          phone_number: signupData.phoneNumber,
          phone_verified: true,
          email_verified: true,
        });

        if (profileError) {
          console.error("Profile creation error:", profileError);
          throw profileError;
        }
      }

      // Clear session storage
      sessionStorage.removeItem("signupData");

      toast({
        title: "Phone verified!",
        description: "Let's set up your profile.",
      });

      navigate("/profile-setup");
    } catch (error: any) {
      console.error("Verification error:", error);
      toast({
        title: "Verification failed",
        description: error.message || "Invalid code. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!signupData) return;

    setResending(true);

    try {
      const response = await supabase.functions.invoke("twilio-send-code", {
        body: { phoneNumber: signupData.phoneNumber },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      toast({
        title: "Code resent!",
        description: "Check your phone for the new code.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to resend code.",
        variant: "destructive",
      });
    } finally {
      setResending(false);
    }
  };

  const maskedPhone = signupData?.phoneNumber 
    ? `${signupData.phoneNumber.slice(0, -4)}****` 
    : "";

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full">
        {/* Back Button */}
        <button
          onClick={() => navigate("/signup")}
          className="absolute top-6 left-6 flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Phone className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold font-display text-foreground mb-2">
            Verify Your Phone
          </h1>
          <p className="text-muted-foreground">
            Enter the 6-digit code sent to<br />
            <span className="text-foreground font-medium">{maskedPhone}</span>
          </p>
        </div>

        {/* OTP Input */}
        <div className="flex justify-center mb-8 animate-slide-up">
          <InputOTP
            value={code}
            onChange={setCode}
            maxLength={6}
            onComplete={handleVerify}
          >
            <InputOTPGroup className="gap-2">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  className="w-12 h-14 text-xl font-semibold rounded-xl border-2 border-input bg-card"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        {/* Verify Button */}
        <Button
          onClick={handleVerify}
          className="w-full h-14 text-lg btn-primary-gradient rounded-xl mb-4"
          disabled={code.length !== 6 || loading}
        >
          {loading ? (
            <span className="animate-pulse">Verifying...</span>
          ) : (
            "Verify Phone"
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
          {resending ? "Sending..." : "Resend code"}
        </button>
      </div>
    </div>
  );
};

export default VerifyPhone;
