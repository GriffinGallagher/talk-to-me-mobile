import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  RekognitionClient,
  CompareFacesCommand,
  DetectFacesCommand,
} from "https://esm.sh/@aws-sdk/client-rekognition@3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SIMILARITY_THRESHOLD = 85;

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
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
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const awsAccessKeyId = Deno.env.get("AWS_ACCESS_KEY_ID");
    const awsSecretAccessKey = Deno.env.get("AWS_SECRET_ACCESS_KEY");
    const awsRegion = Deno.env.get("AWS_REGION") || "us-east-1";

    if (!awsAccessKeyId || !awsSecretAccessKey) {
      console.error("AWS_ACCESS_KEY_ID or AWS_SECRET_ACCESS_KEY not set");
      return new Response(
        JSON.stringify({ error: "Face verification is not configured" }),
        { status: 503, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabase.auth.getUser(token);

    if (userError || !userData?.user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userId = userData.user.id;
    console.log("verify-face: auth ok, userId:", userId.slice(0, 8) + "...");

    const body = await req.json() as { imageBase64?: string };
    const imageBase64 = body?.imageBase64;
    if (!imageBase64 || typeof imageBase64 !== "string") {
      return new Response(
        JSON.stringify({ error: "imageBase64 is required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get user's primary profile photo (first by display_order)
    const { data: photos, error: photosError } = await supabase
      .from("profile_photos")
      .select("storage_path")
      .eq("user_id", userId)
      .order("display_order", { ascending: true })
      .limit(1);

    if (photosError || !photos?.length) {
      console.log("verify-face: no profile photos");
      return new Response(
        JSON.stringify({ error: "No profile photo found. Upload a profile photo first." }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    console.log("verify-face: photos fetched, downloading profile photo");

    const { data: profilePhotoBlob, error: downloadError } = await supabase.storage
      .from("profile-photos")
      .download(photos[0].storage_path);

    if (downloadError || !profilePhotoBlob) {
      console.error("Profile photo download error:", downloadError);
      return new Response(
        JSON.stringify({ error: "Could not load profile photo" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("verify-face: converting images to bytes");
    const profilePhotoBytes = new Uint8Array(await profilePhotoBlob.arrayBuffer());
    const selfieBytes = base64ToUint8Array(imageBase64);
    console.log("verify-face: bytes ready, calling Rekognition DetectFaces");

    const rekognition = new RekognitionClient({
      region: awsRegion,
      credentials: {
        accessKeyId: awsAccessKeyId,
        secretAccessKey: awsSecretAccessKey,
      },
    });

    // Detect faces in each image so we can tell the user which photo (or both) has no detectable face
    let profilePhotoHasFace = false;
    let selfieHasFace = false;

    try {
      const profileFaces = await rekognition.send(
        new DetectFacesCommand({ Image: { Bytes: profilePhotoBytes } })
      );
      profilePhotoHasFace = (profileFaces.FaceDetails?.length ?? 0) > 0;
    } catch (e) {
      console.error("DetectFaces (profile photo) error:", e);
    }

    try {
      const selfieFaces = await rekognition.send(
        new DetectFacesCommand({ Image: { Bytes: selfieBytes } })
      );
      selfieHasFace = (selfieFaces.FaceDetails?.length ?? 0) > 0;
    } catch (e) {
      console.error("DetectFaces (selfie) error:", e);
    }
    console.log("verify-face: DetectFaces done, profileHasFace:", profilePhotoHasFace, "selfieHasFace:", selfieHasFace);

    if (!profilePhotoHasFace || !selfieHasFace) {
      const parts: string[] = [];
      const suggestions: string[] = [];
      if (!profilePhotoHasFace) {
        parts.push("your first profile photo");
        suggestions.push("use a clear photo of your face as your first profile photo (Settings → edit profile photos)");
      }
      if (!selfieHasFace) {
        parts.push("your selfie");
        suggestions.push("make sure your face is clearly visible and well lit when you take the selfie");
      }
      const which = parts.length === 2
        ? "We couldn't find a face in your first profile photo or in your selfie."
        : `We couldn't find a face in ${parts[0]}.`;
      const suggestion = suggestions.length === 2
        ? "Please use a clear photo of your face as your first profile photo, and make sure your selfie clearly shows your face in good lighting, then try again."
        : `Please ${suggestions[0]}, then try again.`;
      return new Response(
        JSON.stringify({
          error: `${which} ${suggestion}`,
        }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const command = new CompareFacesCommand({
      SourceImage: { Bytes: profilePhotoBytes },
      TargetImage: { Bytes: selfieBytes },
      SimilarityThreshold: SIMILARITY_THRESHOLD,
    });

    console.log("verify-face: calling CompareFaces");
    let compareResult;
    try {
      compareResult = await rekognition.send(command);
    } catch (rekErr: unknown) {
      const errMsg = rekErr instanceof Error ? rekErr.message : String(rekErr);
      const errName = rekErr instanceof Error ? (rekErr as { name?: string }).name : "";
      console.error("Rekognition CompareFaces error:", errName, errMsg);
      if (
        errName === "InvalidParameterException" ||
        errMsg.includes("InvalidParameter") ||
        errMsg.toLowerCase().includes("no face")
      ) {
        return new Response(
          JSON.stringify({
            error:
              "We couldn't match the faces. Please ensure both your first profile photo and your selfie clearly show your face in good lighting, then try again.",
          }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      if (
        errMsg.includes("ImageTooLarge") ||
        errMsg.includes("InvalidImageFormat")
      ) {
        return new Response(
          JSON.stringify({
            error: "Image format or size is not supported. Please try again with a clear photo.",
          }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      throw rekErr;
    }

    const faceMatches = compareResult.FaceMatches ?? [];
    const verified = faceMatches.length > 0 && (faceMatches[0].Similarity ?? 0) >= SIMILARITY_THRESHOLD;
    console.log("verify-face: CompareFaces done, verified:", verified);

    if (verified) {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          face_verified: true,
          face_verified_at: new Date().toISOString(),
        })
        .eq("user_id", userId);

      if (updateError) {
        console.error("Profile update error:", updateError);
        return new Response(
          JSON.stringify({ error: "Verification succeeded but profile update failed" }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      console.log("verify-face: profile updated, returning 200");
    }

    return new Response(
      JSON.stringify({ verified }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (err) {
    console.error("verify-face error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Verification failed" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
