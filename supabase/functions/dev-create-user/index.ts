/**
 * Dev-only: create auth user + profile via Admin API.
 * Bypasses the public signUp rate limit. Only use when VITE_SKIP_PHONE_VERIFICATION is true.
 */
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface DevCreateUserRequest {
  phoneNumber: string;
  password: string;
  firstName: string;
  age: number;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    let body: DevCreateUserRequest;
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON body" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    const { phoneNumber, password, firstName, age } = body;

    const ageNum = age != null ? Number(age) : NaN;
    if (!phoneNumber || !String(password ?? "").trim() || !String(firstName ?? "").trim() || Number.isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
      return new Response(
        JSON.stringify({ error: "phoneNumber, password, firstName (non-empty), and age (18–100) are required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server configuration error: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set for the Edge Function" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const digits = phoneNumber.replace(/\D/g, "");
    const pseudoEmail = `p${digits}@phone.talktome.app`;

    // Create user via Admin API (not subject to public signup rate limit)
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
        return new Response(
          JSON.stringify({ code: "already_exists", error: createError.message }),
          {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          }
        );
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
        return new Response(
          JSON.stringify({ code: "already_exists", error: profileError.message }),
          {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          }
        );
      }
      throw profileError;
    }

    return new Response(
      JSON.stringify({ success: true, userId }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in dev-create-user:", error);
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
