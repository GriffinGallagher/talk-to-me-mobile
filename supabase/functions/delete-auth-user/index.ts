import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface DeleteUserRequest {
  userId: string;
}

/** Verify the request is from the user themselves (JWT sub must match userId). */
function getAuthenticatedUserId(req: Request): string | null {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authenticatedUserId = getAuthenticatedUserId(req);
    if (!authenticatedUserId) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { userId }: DeleteUserRequest = await req.json();

    if (!userId) {
      throw new Error("User ID is required");
    }

    if (userId !== authenticatedUserId) {
      return new Response(
        JSON.stringify({ error: "You can only delete your own account" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Server configuration error");
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // 1. Delete user's profile photos from storage (path: userId/*)
    const { data: files } = await supabaseAdmin.storage
      .from("profile-photos")
      .list(userId, { limit: 1000 });
    if (files?.length) {
      const paths = files.map((f) => `${userId}/${f.name}`);
      await supabaseAdmin.storage.from("profile-photos").remove(paths);
    }

    // 2. Delete related rows (no FK to auth.users; must delete explicitly)
    await supabaseAdmin.from("call_requests").delete().or(`from_user_id.eq.${userId},to_user_id.eq.${userId}`);
    await supabaseAdmin.from("likes").delete().or(`from_user_id.eq.${userId},to_user_id.eq.${userId}`);
    await supabaseAdmin.from("blocks").delete().or(`blocker_id.eq.${userId},blocked_user_id.eq.${userId}`);
    await supabaseAdmin.from("reports").delete().or(`reporter_id.eq.${userId},reported_user_id.eq.${userId}`);

    // 3. Delete the auth user (cascades to profiles and profile_photos)
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (error) {
      console.error("Error deleting user:", error);
      throw new Error(`Failed to delete user: ${error.message}`);
    }

    console.log("Successfully deleted auth user:", userId);

    return new Response(
      JSON.stringify({ success: true }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in delete-auth-user:", error);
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
