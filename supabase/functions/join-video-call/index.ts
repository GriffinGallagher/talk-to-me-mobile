import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface JoinRequest {
  videoCallId: string;
}

const CALL_DURATION_SECONDS = 30;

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
    console.log("User joining call:", userId);

    const { videoCallId }: JoinRequest = await req.json();

    if (!videoCallId) {
      throw new Error("Missing videoCallId");
    }

    // Use service role to update
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Fetch the video call
    const { data: videoCall, error: fetchError } = await supabaseAdmin
      .from("video_calls")
      .select("*")
      .eq("id", videoCallId)
      .single();

    if (fetchError || !videoCall) {
      console.error("Video call not found:", fetchError);
      return new Response(
        JSON.stringify({ error: "Video call not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Verify user is a participant
    if (videoCall.participant_1 !== userId && videoCall.participant_2 !== userId) {
      return new Response(
        JSON.stringify({ error: "Not a participant" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // =====================================================
    // BLOCK CHECK: Prevent blocked users from joining calls
    // =====================================================
    const { data: blockExists, error: blockError } = await supabaseAdmin
      .from("blocks")
      .select("id")
      .or(`and(blocker_id.eq.${videoCall.participant_1},blocked_user_id.eq.${videoCall.participant_2}),and(blocker_id.eq.${videoCall.participant_2},blocked_user_id.eq.${videoCall.participant_1})`)
      .maybeSingle();

    if (blockError) {
      console.error("Error checking blocks:", blockError);
    }

    // Only block new joins - don't kick users out of active calls
    if (blockExists && videoCall.status !== "active") {
      console.log("Block exists between participants - preventing join");
      return new Response(
        JSON.stringify({ error: "Cannot join call - user is blocked" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Determine which participant field to update
    const isParticipant1 = videoCall.participant_1 === userId;
    const updateField = isParticipant1 ? "participant_1_joined" : "participant_2_joined";

    console.log(`Marking ${updateField} = true for call ${videoCallId}`);

    // Update the join status
    const { error: updateError } = await supabaseAdmin
      .from("video_calls")
      .update({ [updateField]: true })
      .eq("id", videoCallId);

    if (updateError) {
      console.error("Failed to update join status:", updateError);
      throw new Error("Failed to update join status");
    }

    // Refetch to check if both have joined
    const { data: updatedCall, error: refetchError } = await supabaseAdmin
      .from("video_calls")
      .select("participant_1_joined, participant_2_joined, status, call_started_at")
      .eq("id", videoCallId)
      .single();

    if (refetchError) {
      console.error("Failed to refetch call:", refetchError);
      throw new Error("Failed to verify join status");
    }

    console.log("Updated call state:", updatedCall);

    // If both joined, activate the call and set the authoritative start time
    if (updatedCall.participant_1_joined && updatedCall.participant_2_joined && updatedCall.status !== "active") {
      console.log("Both participants joined - activating call with authoritative start time");
      
      const callStartedAt = new Date().toISOString();
      
      const { error: activateError } = await supabaseAdmin
        .from("video_calls")
        .update({ 
          status: "active",
          call_started_at: callStartedAt,
          call_duration_seconds: CALL_DURATION_SECONDS
        })
        .eq("id", videoCallId);

      if (activateError) {
        console.error("Failed to activate call:", activateError);
      } else {
        console.log("Call activated successfully with start time:", callStartedAt);
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          status: "active", 
          bothJoined: true,
          callStartedAt,
          callDurationSeconds: CALL_DURATION_SECONDS
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        status: updatedCall.status,
        bothJoined: updatedCall.participant_1_joined && updatedCall.participant_2_joined,
        callStartedAt: updatedCall.call_started_at,
        callDurationSeconds: CALL_DURATION_SECONDS
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in join-video-call:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
