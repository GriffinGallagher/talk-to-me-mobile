import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const dailyApiKey = Deno.env.get("DAILY_API_KEY");

    if (!dailyApiKey) {
      console.error("DAILY_API_KEY not configured");
      return new Response(
        JSON.stringify({ success: false, error: "Daily API key not configured" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("Testing Daily.co API key...");

    // Create a unique test room name
    const roomName = `test-room-${Date.now()}`;

    console.log("Creating test room:", roomName);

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
          exp: Math.floor(Date.now() / 1000) + 600, // Expires in 10 minutes (short for test)
        },
      }),
    });

    const responseText = await dailyResponse.text();
    console.log("Daily API response status:", dailyResponse.status);

    if (!dailyResponse.ok) {
      console.error("Daily API error:", responseText);
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Daily API request failed",
          status: dailyResponse.status,
          details: responseText
        }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const dailyRoom = JSON.parse(responseText);
    console.log("Test room created successfully:", dailyRoom.url);

    // Generate join links for two test users
    const user1JoinUrl = `${dailyRoom.url}?userName=TestUser1`;
    const user2JoinUrl = `${dailyRoom.url}?userName=TestUser2`;

    return new Response(
      JSON.stringify({
        success: true,
        message: "Daily.co API key is working correctly!",
        roomName: roomName,
        roomUrl: dailyRoom.url,
        expiresIn: "10 minutes",
        testLinks: {
          user1: user1JoinUrl,
          user2: user2JoinUrl,
        },
        roomDetails: {
          id: dailyRoom.id,
          name: dailyRoom.name,
          privacy: dailyRoom.privacy,
          maxParticipants: 2,
        }
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in test-daily-room:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
