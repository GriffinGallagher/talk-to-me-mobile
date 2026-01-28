import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Phone, Mail, User, Calendar, Shield, ArrowRight } from "lucide-react";

const SignUp = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    age: "",
    email: "",
    phoneNumber: "",
    password: "",
  });

  const validateAge = (age: string): boolean => {
    const ageNum = parseInt(age, 10);
    return !isNaN(ageNum) && ageNum >= 18 && ageNum <= 100;
  };

  const formatPhoneNumber = (phone: string): string => {
    // Remove all non-digit characters except +
    const cleaned = phone.replace(/[^\d+]/g, "");
    // Ensure it starts with + for international format
    if (!cleaned.startsWith("+")) {
      return `+1${cleaned}`; // Default to US
    }
    return cleaned;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateAge(formData.age)) {
      toast({
        title: "Invalid age",
        description: "You must be between 18 and 100 years old.",
        variant: "destructive",
      });
      return;
    }

    const formattedPhone = formatPhoneNumber(formData.phoneNumber);
    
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
      // Store signup data in session storage for later use
      sessionStorage.setItem("signupData", JSON.stringify({
        firstName: formData.firstName.trim(),
        age: parseInt(formData.age, 10),
        email: formData.email.trim(),
        phoneNumber: formattedPhone,
        password: formData.password,
      }));

      // Send verification code via Twilio
      const response = await supabase.functions.invoke("twilio-send-code", {
        body: { phoneNumber: formattedPhone },
      });

      if (response.error) {
        throw new Error(response.error.message || "Failed to send verification code");
      }

      toast({
        title: "Verification code sent!",
        description: "Check your phone for the SMS code.",
      });

      navigate("/verify-phone");
    } catch (error: any) {
      console.error("Signup error:", error);
      toast({
        title: "Error",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-container">
      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold font-display text-foreground mb-2">
            Join Talk To Me
          </h1>
          <p className="text-muted-foreground">
            Connect with people through quick video calls
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 animate-slide-up">
          {/* First Name */}
          <div className="space-y-2">
            <Label htmlFor="firstName" className="text-sm font-medium flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              First Name
            </Label>
            <Input
              id="firstName"
              type="text"
              placeholder="Enter your first name"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              className="input-mobile"
              required
              maxLength={50}
            />
          </div>

          {/* Age */}
          <div className="space-y-2">
            <Label htmlFor="age" className="text-sm font-medium flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              Age
            </Label>
            <Input
              id="age"
              type="number"
              placeholder="18-100"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              className="input-mobile"
              required
              min={18}
              max={100}
            />
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary" />
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="input-mobile"
              required
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-sm font-medium flex items-center gap-2">
              <Phone className="w-4 h-4 text-primary" />
              Phone Number
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+1 (555) 000-0000"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              className="input-mobile"
              required
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-medium flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              Password
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Create a secure password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="input-mobile"
              required
              minLength={6}
            />
          </div>

          {/* Privacy Notice */}
          <div className="bg-secondary/50 rounded-xl p-4 text-sm text-muted-foreground">
            <p className="flex items-start gap-2">
              <Shield className="w-4 h-4 mt-0.5 text-accent flex-shrink-0" />
              <span>
                Your phone number and handle are <strong className="text-foreground">only shared if you choose</strong>. 
                We respect your privacy.
              </span>
            </p>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full h-14 text-lg btn-primary-gradient rounded-xl"
            disabled={loading}
          >
            {loading ? (
              <span className="animate-pulse">Sending code...</span>
            ) : (
              <>
                Continue
                <ArrowRight className="ml-2 w-5 h-5" />
              </>
            )}
          </Button>
        </form>

        {/* Login Link */}
        <p className="text-center mt-6 text-muted-foreground">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="text-primary font-medium hover:underline"
          >
            Log in
          </button>
        </p>
      </div>
    </div>
  );
};

export default SignUp;
