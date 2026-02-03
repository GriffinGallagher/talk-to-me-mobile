import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Camera, Loader2, CheckCircle, XCircle, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { FunctionsHttpError } from "@supabase/supabase-js";

interface FaceVerificationProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function FaceVerification({ open, onOpenChange, onSuccess }: FaceVerificationProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<"idle" | "camera" | "capturing" | "verifying" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [profilePhotoLoading, setProfilePhotoLoading] = useState(false);
  const { toast } = useToast();

  // Fetch primary profile photo (first by display_order) when dialog opens
  useEffect(() => {
    if (!open) {
      setProfilePhotoUrl(null);
      return;
    }
    let cancelled = false;
    setProfilePhotoLoading(true);
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      const { data: photos } = await supabase
        .from("profile_photos")
        .select("storage_path")
        .eq("user_id", user.id)
        .order("display_order", { ascending: true })
        .limit(1);
      if (cancelled || !photos?.length) {
        if (!cancelled) setProfilePhotoLoading(false);
        return;
      }
      const { data: urlData } = supabase.storage
        .from("profile-photos")
        .getPublicUrl(photos[0].storage_path);
      if (!cancelled) {
        setProfilePhotoUrl(urlData?.publicUrl ?? null);
        setProfilePhotoLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      setProfilePhotoLoading(false);
    };
  }, [open]);

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("Camera is not supported in this browser.");
      setStatus("error");
      return;
    }
    setErrorMessage(null);
    setStatus("camera");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not access camera.";
      setErrorMessage(msg);
      setStatus("error");
      toast({
        title: "Camera access denied",
        description: msg,
        variant: "destructive",
      });
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setStatus("idle");
      setErrorMessage(null);
    } else {
      startCamera();
    }
    return () => stopCamera();
  }, [open]);

  const captureAndVerify = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth) return;

    setStatus("capturing");
    // Resize to max 480px on longest side to keep payload small and avoid Edge Function CPU/time limits
    const maxSize = 480;
    const w = video.videoWidth;
    const h = video.videoHeight;
    const scale = Math.min(maxSize / w, maxSize / h, 1);
    const cw = Math.round(w * scale);
    const ch = Math.round(h * scale);
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setStatus("error");
      setErrorMessage("Could not get canvas context.");
      return;
    }
    ctx.drawImage(video, 0, 0, w, h, 0, 0, cw, ch);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;

    setStatus("verifying");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) {
        throw new Error("Not signed in.");
      }

      const response = await supabase.functions.invoke("verify-face", {
        body: { imageBase64: base64 },
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.error) {
        let message = response.error.message || "Verification request failed.";
        let statusCode: number | undefined;
        if (response.error instanceof FunctionsHttpError && response.error.context) {
          const ctx = response.error.context as Response;
          statusCode = ctx.status;
          try {
            const body = await ctx.json() as { error?: string } | null;
            if (body?.error && typeof body.error === "string") {
              message = body.error;
            } else if (statusCode !== undefined) {
              message = `${message} (${statusCode})`;
            }
          } catch {
            if (statusCode !== undefined) {
              message = `${message} (${statusCode})`;
            }
          }
        }
        throw new Error(message);
      }

      const verified = (response.data as { verified?: boolean })?.verified === true;
      if (verified) {
        setStatus("success");
        toast({ title: "Face verified", description: "Your profile is now verified." });
        onSuccess?.();
        setTimeout(() => onOpenChange(false), 1500);
      } else {
        setStatus("error");
        setErrorMessage("Face did not match your profile photo. Please try again in good lighting.");
        toast({
          title: "Verification failed",
          description: "Face did not match your profile photo.",
          variant: "destructive",
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Verification failed.";
      setStatus("error");
      setErrorMessage(msg);
      toast({
        title: "Verification failed",
        description: msg,
        variant: "destructive",
      });
    }
  };

  const handleClose = (open: boolean) => {
    if (!open) stopCamera();
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="w-5 h-5" />
            Verify your face
          </DialogTitle>
          <DialogDescription>
            We'll compare your selfie to your first profile photo below. Make sure your face is clearly visible and well lit.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {status === "camera" && (
            <>
              {/* Show the photo we're comparing against */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Comparing to this photo (your first profile photo)</p>
                {profilePhotoLoading ? (
                  <div className="aspect-square max-w-[140px] mx-auto rounded-xl bg-muted flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                  </div>
                ) : profilePhotoUrl ? (
                  <div className="aspect-square max-w-[140px] mx-auto rounded-xl overflow-hidden border-2 border-primary/30 bg-muted">
                    <img
                      src={profilePhotoUrl}
                      alt="Your first profile photo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-square max-w-[140px] mx-auto rounded-xl bg-muted flex items-center justify-center">
                    <User className="w-12 h-12 text-muted-foreground" />
                  </div>
                )}
              </div>
              {/* Live camera for selfie */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Take a selfie now</p>
                <div className="relative aspect-[4/3] max-h-64 w-full overflow-hidden rounded-lg bg-muted">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover mirror"
                    style={{ transform: "scaleX(-1)" }}
                  />
                  <canvas ref={canvasRef} className="hidden" />
                </div>
              </div>
            </>
          )}

          {status === "verifying" && (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <Loader2 className="w-12 h-12 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Verifying your face...</p>
            </div>
          )}

          {status === "success" && (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <CheckCircle className="w-12 h-12 text-green-500" />
              <p className="text-sm font-medium text-foreground">Verified!</p>
            </div>
          )}

          {(status === "error" || errorMessage) && (
            <div className="flex flex-col items-center justify-center py-4 gap-2">
              <XCircle className="w-10 h-10 text-destructive" />
              <p className="text-sm text-center text-muted-foreground">{errorMessage}</p>
              <Button variant="outline" size="sm" onClick={startCamera}>
                Try again
              </Button>
            </div>
          )}
        </div>

        <DialogFooter>
          {status === "camera" && (
            <>
              <Button variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button onClick={captureAndVerify}>
                <Camera className="w-4 h-4 mr-2" />
                Take photo
              </Button>
            </>
          )}
          {(status === "success" || status === "error") && (
            <Button onClick={() => handleClose(false)}>Close</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
