import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface PhoneLoginRequest {
  phoneNumber: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { phoneNumber }: PhoneLoginRequest = await req.json();

    if (!phoneNumber) {
      throw new Error("Phone number is required");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Missing Supabase credentials");
      throw new Error("Server configuration error");
    }

    // Create admin client
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Find user by phone number
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("user_id")
      .eq("phone_number", phoneNumber)
      .single();

    if (profileError || !profile) {
      console.error("Profile lookup error:", profileError);
      throw new Error("Account not found");
    }

    // Get user details
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserById(
      profile.user_id
    );

    if (userError || !userData.user) {
      console.error("User lookup error:", userError);
      throw new Error("Account not found");
    }

    // Generate a session token for the user using admin API
    // This creates a valid session after phone verification
    const { data: sessionData, error: sessionError } = await supabaseAdmin.auth.admin.createUser({
      email: userData.user.email!,
      email_confirm: true,
    }).catch(() => ({ data: null, error: null }));

    // Use the admin API to generate a link and extract session
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: userData.user.email!,
    });

    if (linkError || !linkData) {
      console.error("Link generation error:", linkError);
      throw new Error("Failed to generate authentication token");
    }

    // Extract the token from the link
    const url = new URL(linkData.properties.action_link);
    const token = url.searchParams.get("token");

    if (!token) {
      throw new Error("Failed to extract authentication token");
    }

    // Verify the token to get a session
    const { data: verifyData, error: verifyError } = await supabaseAdmin.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: "recovery",
    });

    if (verifyError || !verifyData.session) {
      console.error("Token verification error:", verifyError);
      throw new Error("Failed to create session");
    }

    console.log("Login successful for:", phoneNumber);

    return new Response(
      JSON.stringify({
        success: true,
        token: {
          access_token: verifyData.session.access_token,
          refresh_token: verifyData.session.refresh_token,
        },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in phone-login:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
