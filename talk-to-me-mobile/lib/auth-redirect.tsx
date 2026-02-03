import { useEffect } from "react";
import { useRouter, useSegments } from "expo-router";
import { useAuth } from "./auth-context";

const PROTECTED_SEGMENTS = ["index", "waiting-room", "call-countdown", "video-call"];
const AUTH_SEGMENTS = ["login", "signup", "verify-phone"];

/**
 * Redirects unauthenticated users to /login and authenticated users away from auth screens to /.
 * Call this inside AuthProvider so useAuth() is available.
 */
export function AuthRedirect() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const segment = segments[0] as string | undefined;
    const isProtected = segment && PROTECTED_SEGMENTS.includes(segment);
    const isAuthScreen = segment && AUTH_SEGMENTS.includes(segment);
    // When app first boots, segments can be empty; treat as root and send unauthenticated to login
    const isRootOrProtected = isProtected || segment === "index" || segments.length === 0;

    if (!user && isRootOrProtected) {
      router.replace("/login");
      return;
    }
    if (user && isAuthScreen) {
      router.replace("/");
    }
  }, [user, loading, segments, router]);

  return null;
}
