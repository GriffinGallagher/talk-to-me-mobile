import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Phone, ArrowLeft, RefreshCw } from "lucide-react";

interface SignupData {
  firstName: string;
  age: number;
  phoneNumber: string;
  password: string;
  verificationSid?: string | null;
  /** When true (dev mode), skip Twilio OTP and create account on button click */
  skipVerification?: boolean;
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

  const createAccountAndContinue = async (data: SignupData) => {
    const digits = data.phoneNumber.replace(/\D/g, "");
    const pseudoEmail = `p${digits}@phone.talktome.app`;

    // Dev mode: create user via edge function (Admin API) to bypass signup rate limit
    if (data.skipVerification) {
      const res = await supabase.functions.invoke("dev-create-user", {
        body: {
          phoneNumber: data.phoneNumber,
          password: data.password,
          firstName: String(data.firstName).trim(),
          age: Number(data.age),
        },
      });

      if (res.error) {
        let message = res.error.message || "Dev signup failed";
        if (res.error instanceof FunctionsHttpError && res.error.context) {
          try {
            const text = await res.error.context.text();
            const body = text ? JSON.parse(text) : null;
            if (body?.error && typeof body.error === "string") {
              message = body.error;
            }
          } catch {
            // keep message from res.error.message
          }
        }
        console.error("[dev-create-user]", res.error);
        throw new Error(message);
      }

      const payload = res.data as { success?: boolean; code?: string; error?: string };
      if (payload?.code === "already_exists" || payload?.success) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: pseudoEmail,
          password: data.password,
        });
        if (signInError) {
          toast({
            title: "Account exists",
            description: "Log in on the login page with this phone and password.",
            variant: "destructive",
          });
          sessionStorage.removeItem("signupData");
          navigate("/login");
          return;
        }
        sessionStorage.removeItem("signupData");
        toast({
          title: "Phone verified!",
          description: "Let's set up your profile.",
        });
        navigate("/profile-setup");
        return;
      }
      if (payload?.error) throw new Error(payload.error);
      return;
    }

    // Normal flow: public signUp (subject to rate limit)
    let userId: string;

    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email: pseudoEmail,
      password: data.password,
    });

    if (signUpError) {
      if (
        signUpError.message.includes("already registered") ||
        signUpError.message.includes("already exists") ||
        signUpError.message.includes("User already registered")
      ) {
        const { data: signInData, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: pseudoEmail,
            password: data.password,
          });

        if (signInError) {
          toast({
            title: "Account already exists",
            description:
              "This phone number is already registered. Please log in instead.",
            variant: "destructive",
          });
          sessionStorage.removeItem("signupData");
          navigate("/login");
          return;
        }
        userId = signInData.user.id;
      } else {
        throw signUpError;
      }
    } else if (authData.user) {
      userId = authData.user.id;
    } else {
      throw new Error("Failed to create user account");
    }

    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (existingProfile) {
      toast({
        title: "Account already exists",
        description: "This account is already registered. Please log in instead.",
        variant: "destructive",
      });
      sessionStorage.removeItem("signupData");
      navigate("/login");
      return;
    }

    const profileResponse = await supabase.from("profiles").insert({
      user_id: userId,
      first_name: data.firstName,
      age: data.age,
      phone_number: data.phoneNumber,
      phone_verified: true,
      email_verified: true,
    });

    const profileError = profileResponse.error;
    if (profileError) {
      if (
        profileError.code === "23505" ||
        profileError.message.includes("duplicate") ||
        profileError.message.includes("unique") ||
        profileError.message.includes("violates unique constraint")
      ) {
        toast({
          title: "Account already exists",
          description:
            "This phone number is already registered. Please log in instead.",
          variant: "destructive",
        });
        sessionStorage.removeItem("signupData");
        navigate("/login");
        return;
      }
      throw profileError;
    }

    sessionStorage.removeItem("signupData");
    toast({
      title: "Phone verified!",
      description: "Let's set up your profile.",
    });
    navigate("/profile-setup");
  };

  const handleVerify = async () => {
    if (!signupData) return;
    if (!signupData.skipVerification && code.length !== 6) return;

    setLoading(true);

    try {
      if (!signupData.skipVerification) {
        const verificationSid = signupData.verificationSid ?? undefined;
        if (!verificationSid) {
          console.warn(
            "VerifyPhone: no verificationSid in signupData – ensure you did a fresh sign-up after deploying twilio-send-code"
          );
        }
        const verifyResponse = await supabase.functions.invoke(
          "twilio-verify-code",
          {
            body: {
              verificationSid,
              phoneNumber: signupData.phoneNumber,
              code,
            },
          }
        );

        if (verifyResponse.error) {
          let message =
            verifyResponse.error.message || "Verification failed";
          if (
            verifyResponse.error instanceof FunctionsHttpError &&
            verifyResponse.error.context
          ) {
            try {
              const body = await verifyResponse.error.context.json();
              if (body?.error && typeof body.error === "string") {
                message = body.error;
              }
            } catch {
              // keep default
            }
          }
          throw new Error(message);
        }
        if (!verifyResponse.data?.valid) {
          const status = verifyResponse.data?.status;
          if (status === "pending") {
            throw new Error(
              "Invalid verification code. Please check the code and try again."
            );
          }
          if (status === "canceled" || status === "expired") {
            throw new Error("Verification expired. Please request a new code.");
          }
          throw new Error("Invalid verification code");
        }
      }

      await createAccountAndContinue(signupData);
    } catch (error: any) {
      console.error("Verification error:", error);
      let description = error.message || "Invalid code. Please try again.";
      if (
        description.toLowerCase().includes("rate limit") ||
        description.toLowerCase().includes("too many")
      ) {
        // Auth signup rate limit is ~1 hour; Twilio is shorter
        description = description.toLowerCase().includes("email")
          ? "Too many sign-up attempts. Please wait about an hour and try again."
          : "Too many verification attempts. Please wait 5–10 minutes, then try again or use Resend code.";
      } else if (
        description.includes("requested resource") ||
        description.includes("not found") ||
        description.includes("expired or not found")
      ) {
        description =
          "Verification expired or not found. Codes expire in 10 minutes. Tap Resend code, then enter the new code right away.";
      } else if (
        description.toLowerCase().includes("email") &&
        description.toLowerCase().includes("invalid")
      ) {
        description =
          "We couldn't create your account right now. Please try again or contact support.";
      }
      toast({
        title: "Verification failed",
        description,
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
      let description = error.message || "Failed to resend code.";
      if (
        description.toLowerCase().includes("rate limit") ||
        description.toLowerCase().includes("too many")
      ) {
        description =
          "Too many attempts. Please wait 5–10 minutes before resending.";
      }
      toast({
        title: "Error",
        description,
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
      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full relative">
        {/* Back Button */}
        <button
          onClick={() => navigate("/signup")}
          className="absolute top-6 left-6 flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors z-10"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        {/* Header: TLKD in line with title */}
        <div className="flex items-center gap-4 mb-8 animate-fade-in pl-12">
          <span className="app-name flex-shrink-0">TLKD</span>
          <div className="flex-1 flex flex-col items-center text-center min-w-0 pr-12">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Phone className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold font-display text-foreground mb-2">
              {signupData?.skipVerification ? "Create account (dev)" : "Verify Your Phone"}
            </h1>
            <p className="text-muted-foreground">
              {signupData?.skipVerification ? (
                <>Phone: <span className="text-foreground font-medium">{maskedPhone}</span></>
              ) : (
                <>
                  Enter the 6-digit code sent to<br />
                  <span className="text-foreground font-medium">{maskedPhone}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {signupData?.skipVerification ? (
          <Button
            onClick={handleVerify}
            className="w-full h-14 text-lg btn-primary-gradient rounded-xl mb-4"
            disabled={loading}
          >
            {loading ? (
              <span className="animate-pulse">Creating account...</span>
            ) : (
              "Create account"
            )}
          </Button>
        ) : (
          <>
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
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyPhone;
