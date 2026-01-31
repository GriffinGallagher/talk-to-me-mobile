import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface CreateRoomRequest {
  callRequestId: string;
  participant1: string;
  participant2: string;
  queueType: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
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
    const dailyApiKey = Deno.env.get("DAILY_API_KEY")?.trim();

    if (!dailyApiKey) {
      console.error("DAILY_API_KEY not configured");
      throw new Error("Daily API key not configured");
    }

    // Create Supabase client with user's auth
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify the user (getUser with JWT is recommended for server-side)
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabase.auth.getUser(token);

    if (userError || !userData?.user) {
      console.error("Auth verification failed:", userError);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userId = userData.user.id;
    console.log("Authenticated user:", userId);

    const { callRequestId, participant1, participant2, queueType }: CreateRoomRequest = await req.json();

    if (!callRequestId || !participant1 || !participant2) {
      throw new Error("Missing required fields");
    }

    // Verify the user is one of the participants
    if (userId !== participant1 && userId !== participant2) {
      return new Response(
        JSON.stringify({ error: "Unauthorized - not a participant" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Use service role for all database operations to handle atomicity
    const supabaseServiceRole = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // =====================================================
    // BLOCK CHECK: Prevent blocked users from entering calls
    // =====================================================
    const { data: blockExists, error: blockError } = await supabaseServiceRole
      .from("blocks")
      .select("id")
      .or(`and(blocker_id.eq.${participant1},blocked_user_id.eq.${participant2}),and(blocker_id.eq.${participant2},blocked_user_id.eq.${participant1})`)
      .maybeSingle();

    if (blockError) {
      console.error("Error checking blocks:", blockError);
    }

    if (blockExists) {
      console.log("Block exists between participants - preventing room creation");
      return new Response(
        JSON.stringify({ error: "Cannot create call - user is blocked" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if a room already exists for this call request (any status)
    const { data: existingCall } = await supabaseServiceRole
      .from("video_calls")
      .select("*")
      .eq("call_request_id", callRequestId)
      .maybeSingle();

    if (existingCall) {
      console.log("Returning existing room:", existingCall.daily_room_name);
      return new Response(
        JSON.stringify({
          success: true,
          roomName: existingCall.daily_room_name,
          roomUrl: existingCall.daily_room_url,
          videoCallId: existingCall.id,
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Room name: Daily allows only [A-Za-z0-9_-], max 128 chars
    const safeId = callRequestId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 16);
    const roomName = `ttm-${safeId || "default"}`;

    console.log("Attempting to create/get Daily room:", roomName);

    const dailyHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${dailyApiKey}`,
    };

    const parseDailyError = (text: string, status: number): string => {
      try {
        const j = JSON.parse(text);
        if (j.error || j.message) return j.error || j.message;
      } catch {
        // not json
      }
      return status === 401 ? "Daily API key invalid or expired" : text || "Daily API error";
    };

    // Try to get existing Daily room first (in case another request created it)
    let dailyRoom: { url?: string; name?: string } | null = null;

    const getRoomResponse = await fetch(`https://api.daily.co/v1/rooms/${roomName}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${dailyApiKey}` },
    });

    if (getRoomResponse.ok) {
      dailyRoom = await getRoomResponse.json();
      console.log("Found existing Daily room:", dailyRoom?.url);
    } else {
      const createRoomResponse = await fetch("https://api.daily.co/v1/rooms", {
        method: "POST",
        headers: dailyHeaders,
        body: JSON.stringify({
          name: roomName,
          properties: {
            max_participants: 2,
            enable_chat: false,
            enable_screenshare: false,
            enable_knocking: false,
            enable_prejoin_ui: false,
            start_video_off: false,
            start_audio_off: false,
            exp: Math.floor(Date.now() / 1000) + 3600,
          },
        }),
      });

      if (!createRoomResponse.ok) {
        const errorText = await createRoomResponse.text();
        if (errorText.includes("already exists") || createRoomResponse.status === 409) {
          const retryGet = await fetch(`https://api.daily.co/v1/rooms/${roomName}`, {
            method: "GET",
            headers: { Authorization: `Bearer ${dailyApiKey}` },
          });
          if (retryGet.ok) {
            dailyRoom = await retryGet.json();
            console.log("Retrieved room after conflict:", dailyRoom?.url);
          } else {
            const msg = parseDailyError(errorText, createRoomResponse.status);
            return new Response(JSON.stringify({ error: `Daily: ${msg}` }), {
              status: 400,
              headers: { "Content-Type": "application/json", ...corsHeaders },
            });
          }
        } else {
          const msg = parseDailyError(errorText, createRoomResponse.status);
          return new Response(JSON.stringify({ error: `Daily: ${msg}` }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          });
        }
      } else {
        dailyRoom = await createRoomResponse.json();
        console.log("Daily room created:", dailyRoom?.url);
      }
    }

    const roomUrl = dailyRoom?.url;
    if (!roomUrl) {
      return new Response(
        JSON.stringify({ error: "Daily: Could not get or create room (no url in response)" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Try to insert the video call record, handle conflict if it already exists
    // Use 'joining' status - will be set to 'active' when both participants join
    const { data: videoCall, error: insertError } = await supabaseServiceRole
      .from("video_calls")
      .upsert({
        call_request_id: callRequestId,
        daily_room_name: roomName,
        daily_room_url: roomUrl,
        participant_1: participant1,
        participant_2: participant2,
        queue_type: queueType || "local",
        status: "joining",
        participant_1_joined: false,
        participant_2_joined: false,
      }, {
        onConflict: "call_request_id",
        ignoreDuplicates: false,
      })
      .select()
      .single();

    if (insertError) {
      // If upsert fails, try to fetch the existing record
      console.log("Upsert returned error, fetching existing:", insertError.message);
      const { data: existingVideoCall } = await supabaseServiceRole
        .from("video_calls")
        .select("*")
        .eq("call_request_id", callRequestId)
        .maybeSingle();

      if (existingVideoCall) {
        console.log("Returning existing video call after upsert conflict:", existingVideoCall.id);
        return new Response(
          JSON.stringify({
            success: true,
            roomName: existingVideoCall.daily_room_name,
            roomUrl: existingVideoCall.daily_room_url,
            videoCallId: existingVideoCall.id,
          }),
          { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      
      console.error("Insert error:", insertError);
      return new Response(
        JSON.stringify({ error: `Failed to save video call: ${insertError.message}` }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("Video call saved:", videoCall.id);

    return new Response(
      JSON.stringify({
        success: true,
        roomName: roomName,
        roomUrl,
        videoCallId: videoCall.id,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in create-daily-room:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
