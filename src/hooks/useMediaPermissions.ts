import { useState, useCallback } from "react";

export type MediaPermissionStatus = "idle" | "requesting" | "granted" | "denied" | "unsupported";

export interface MediaPermissionResult {
  granted: boolean;
  error?: string;
}

/**
 * Request camera and microphone access via getUserMedia.
 * On web: triggers the browser permission prompt if not already granted.
 * If already granted, resolves immediately without a visible prompt.
 * For future iOS/Android (Capacitor): same API; ensure native permission
 * strings are set in Info.plist (NSCameraUsageDescription, NSMicrophoneUsageDescription)
 * and AndroidManifest.xml (CAMERA, RECORD_AUDIO).
 */
export async function requestCameraAndMicrophone(): Promise<MediaPermissionResult> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    return {
      granted: false,
      error: "Camera and microphone are not supported in this environment.",
    };
  }

  let stream: MediaStream | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    // Release devices immediately; we only needed to trigger the permission prompt
    stream.getTracks().forEach((track) => track.stop());
    return { granted: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not access camera or microphone.";
    return { granted: false, error: message };
  }
}

/**
 * Check if we're in an environment that supports media permissions (e.g. not SSR).
 */
export function isMediaSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

/**
 * Hook to request and track camera/microphone permission state.
 * Use when the user lands on the app home (e.g. after signup or login) to ensure
 * camera and mic are available for video calls.
 */
export function useMediaPermissions() {
  const [status, setStatus] = useState<MediaPermissionStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const request = useCallback(async (): Promise<MediaPermissionResult> => {
    if (!isMediaSupported()) {
      setStatus("unsupported");
      setError("Camera and microphone are not supported.");
      return { granted: false, error: "Not supported." };
    }

    setStatus("requesting");
    setError(null);

    const result = await requestCameraAndMicrophone();

    if (result.granted) {
      setStatus("granted");
    } else {
      setStatus("denied");
      setError(result.error ?? "Permission denied.");
    }

    return result;
  }, []);

  return { request, status, error };
}
