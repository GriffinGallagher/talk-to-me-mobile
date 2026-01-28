import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface BlockedUserResponse {
  id: string;
  blocked_user_id: string;
  created_at: string;
  profile: {
    first_name: string;
    age: number;
    city: string | null;
    state: string | null;
    gender: string | null;
  } | null;
  photoUrl: string | null;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify user
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.error("Auth verification failed:", claimsError);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userId = claimsData.claims.sub;
    console.log("Fetching blocked users for:", userId);

    // Use service role to bypass RLS and fetch blocked user profiles
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Get all blocks by this user
    const { data: blocks, error: blocksError } = await supabaseAdmin
      .from("blocks")
      .select("id, blocked_user_id, created_at")
      .eq("blocker_id", userId)
      .order("created_at", { ascending: false });

    if (blocksError) {
      console.error("Error fetching blocks:", blocksError);
      throw new Error("Failed to fetch blocked users");
    }

    if (!blocks || blocks.length === 0) {
      return new Response(
        JSON.stringify({ blockedUsers: [] }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Fetch profiles and photos for all blocked users
    const blockedUsers: BlockedUserResponse[] = await Promise.all(
      blocks.map(async (block) => {
        // Fetch profile
        const { data: profileData } = await supabaseAdmin
          .from("profiles")
          .select("first_name, age, city, state, gender")
          .eq("user_id", block.blocked_user_id)
          .maybeSingle();

        // Fetch primary photo
        const { data: photoData } = await supabaseAdmin
          .from("profile_photos")
          .select("storage_path")
          .eq("user_id", block.blocked_user_id)
          .order("display_order", { ascending: true })
          .limit(1)
          .maybeSingle();

        let photoUrl: string | null = null;
        if (photoData?.storage_path) {
          const { data: urlData } = supabaseAdmin.storage
            .from("profile-photos")
            .getPublicUrl(photoData.storage_path);
          photoUrl = urlData.publicUrl;
        }

        return {
          id: block.id,
          blocked_user_id: block.blocked_user_id,
          created_at: block.created_at,
          profile: profileData || null,
          photoUrl,
        };
      })
    );

    console.log(`Returning ${blockedUsers.length} blocked users`);

    return new Response(
      JSON.stringify({ blockedUsers }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in get-blocked-users:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
