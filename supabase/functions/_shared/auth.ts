/**
 * Shared JWT auth for Edge Functions.
 * Use requireUser() in functions that must be called by an authenticated user (rejects anon key).
 * When config.toml has verify_jwt = true (default), the gateway already validates the JWT;
 * this module verifies that the token is a user session (role authenticated), not the anon key.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export type RequireUserResult = { userId: string } | Response;

/**
 * Verifies the request has a valid Supabase user JWT (not anon).
 * Returns { userId } or a 401 Response. Use in protected functions only.
 */
export async function requireUser(req: Request): Promise<RequireUserResult> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !supabaseAnonKey) {
    return new Response(JSON.stringify({ error: "Server configuration error" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const token = authHeader.replace("Bearer ", "");
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);

  if (claimsError || !claimsData?.claims) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  const role = (claimsData.claims as { role?: string }).role;
  const sub = (claimsData.claims as { sub?: string }).sub;
  if (role !== "authenticated" || !sub || typeof sub !== "string") {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  return { userId: sub };
}

/** Helper: if requireUser returned a Response, return it; otherwise continue with userId. */
export function isErrorResponse(result: RequireUserResult): result is Response {
  return result instanceof Response;
}
