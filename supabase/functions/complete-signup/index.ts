/**
 * Production sign-up: create auth user + profile via Admin API after OTP verification.
 * Called from VerifyPhone after twilio-verify-code succeeds. Bypasses RLS so profile
 * insert always succeeds regardless of Supabase "Confirm email" setting.
 * Returns session tokens so the client can setSession() and never needs signInWithPassword.
 */
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface CompleteSignupRequest {
  phoneNumber: string;
  password: string;
  firstName: string;
  age: number;
}

/** Generate a session for an existing user by email (recovery link + verifyOtp). Returns tokens and userId or null. */
async function getSessionAndUserId(
  supabaseAdmin: ReturnType<typeof createClient>,
  email: string
): Promise<{ access_token: string; refresh_token: string; userId: string } | null> {
  const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
    type: "recovery",
    email,
  });
  if (linkError || !linkData?.properties?.hashed_token) return null;
  const { data: verifyData, error: verifyError } = await supabaseAdmin.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: "recovery",
  });
  if (verifyError || !verifyData?.session?.user?.id) return null;
  return {
    access_token: verifyData.session.access_token,
    refresh_token: verifyData.session.refresh_token,
    userId: verifyData.session.user.id,
  };
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    let body: CompleteSignupRequest;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }
    const { phoneNumber, password, firstName, age } = body;

    const ageNum = age != null ? Number(age) : NaN;
    if (!phoneNumber || !String(password ?? "").trim() || !String(firstName ?? "").trim() || Number.isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
      return jsonResponse(
        { error: "phoneNumber, password, firstName (non-empty), and age (18–100) are required" },
        400
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: "Server configuration error" }, 500);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const digits = phoneNumber.replace(/\D/g, "");
    const pseudoEmail = `p${digits}@phone.talktome.app`;

    const { data: userData, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email: pseudoEmail,
        password,
        email_confirm: true,
      });

    if (createError) {
      if (
        createError.message.includes("already been registered") ||
        createError.message.includes("already exists")
      ) {
        const session = await getSessionAndUserId(supabaseAdmin, pseudoEmail);
        if (session) {
          const { userId } = session;
          const token = { access_token: session.access_token, refresh_token: session.refresh_token };
          // Orphan auth user: ensure profile exists (user may exist without profile from a failed signup)
          const { data: existingProfile } = await supabaseAdmin
            .from("profiles")
            .select("user_id")
            .eq("user_id", userId)
            .maybeSingle();
          if (!existingProfile) {
            const { error: profileInsertError } = await supabaseAdmin.from("profiles").insert({
              user_id: userId,
              first_name: String(firstName).trim(),
              age: ageNum,
              phone_number: phoneNumber,
              phone_verified: true,
              email_verified: true,
            });
            if (profileInsertError) {
              console.error("complete-signup: orphan user profile insert failed", profileInsertError);
              return jsonResponse({ code: "already_exists", error: profileInsertError.message }, 200);
            }
          }
          return jsonResponse({ code: "already_exists", token }, 200);
        }
        return jsonResponse({ code: "already_exists", error: createError.message }, 200);
      }
      throw createError;
    }

    const userId = userData.user?.id;
    if (!userId) {
      throw new Error("User was not created");
    }

    const { error: profileError } = await supabaseAdmin.from("profiles").insert({
      user_id: userId,
      first_name: String(firstName).trim(),
      age: ageNum,
      phone_number: phoneNumber,
      phone_verified: true,
      email_verified: true,
    });

    if (profileError) {
      if (
        profileError.code === "23505" ||
        profileError.message.includes("duplicate") ||
        profileError.message.includes("unique")
      ) {
        const session = await getSessionAndUserId(supabaseAdmin, pseudoEmail);
        if (session) {
          const token = { access_token: session.access_token, refresh_token: session.refresh_token };
          return jsonResponse({ code: "already_exists", token }, 200);
        }
        return jsonResponse({ code: "already_exists", error: profileError.message }, 200);
      }
      throw profileError;
    }

    const session = await getSessionAndUserId(supabaseAdmin, pseudoEmail);
    if (session) {
      const token = { access_token: session.access_token, refresh_token: session.refresh_token };
      return jsonResponse({ success: true, userId, token }, 200);
    }
    return jsonResponse({ success: true, userId }, 200);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("complete-signup error:", error);
    return jsonResponse({ error: message }, 500);
  }
};

serve(handler);
