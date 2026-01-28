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
    const dailyApiKey = Deno.env.get("DAILY_API_KEY");

    if (!dailyApiKey) {
      console.error("DAILY_API_KEY not configured");
      throw new Error("Daily API key not configured");
    }

    // Create Supabase client with user's auth
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Verify the user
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

    // Check if a room already exists for this call request
    const { data: existingCall } = await supabase
      .from("video_calls")
      .select("*")
      .eq("call_request_id", callRequestId)
      .eq("status", "active")
      .single();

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

    // Create a unique room name
    const roomName = `ttm-${callRequestId.slice(0, 8)}-${Date.now()}`;

    console.log("Creating Daily room:", roomName);

    // Create room via Daily API
    const dailyResponse = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${dailyApiKey}`,
      },
      body: JSON.stringify({
        name: roomName,
        properties: {
          max_participants: 2,
          enable_chat: false,
          enable_screenshare: false,
          start_video_off: false,
          start_audio_off: false,
          exp: Math.floor(Date.now() / 1000) + 3600, // Expires in 1 hour
        },
      }),
    });

    if (!dailyResponse.ok) {
      const errorText = await dailyResponse.text();
      console.error("Daily API error:", errorText);
      throw new Error("Failed to create Daily room");
    }

    const dailyRoom = await dailyResponse.json();
    console.log("Daily room created:", dailyRoom.url);

    // Store the video call in the database using service role for insert
    const supabaseServiceRole = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: videoCall, error: insertError } = await supabaseServiceRole
      .from("video_calls")
      .insert({
        call_request_id: callRequestId,
        daily_room_name: roomName,
        daily_room_url: dailyRoom.url,
        participant_1: participant1,
        participant_2: participant2,
        queue_type: queueType || "local",
        status: "active",
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      throw new Error("Failed to save video call");
    }

    console.log("Video call saved:", videoCall.id);

    return new Response(
      JSON.stringify({
        success: true,
        roomName: roomName,
        roomUrl: dailyRoom.url,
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
