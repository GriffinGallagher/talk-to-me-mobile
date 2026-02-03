import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../lib/auth-context";
import { AuthRedirect } from "../lib/auth-redirect";

export default function RootLayout() {
  return (
    <AuthProvider>
      <AuthRedirect />
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: true,
        }}
      >
        <Stack.Screen name="index" options={{ title: "Talk to Me" }} />
        <Stack.Screen name="login" options={{ title: "Log In", headerBackVisible: false }} />
        <Stack.Screen name="signup" options={{ title: "Sign Up" }} />
        <Stack.Screen name="verify-phone" options={{ title: "Verify Phone" }} />
        <Stack.Screen name="waiting-room" options={{ title: "Waiting Room" }} />
        <Stack.Screen name="call-countdown" options={{ title: "Get Ready" }} />
        <Stack.Screen name="video-call" options={{ title: "Video Call", headerShown: false }} />
        <Stack.Screen name="terms" options={{ title: "Terms of Service" }} />
        <Stack.Screen name="privacy" options={{ title: "Privacy Policy" }} />
      </Stack>
    </AuthProvider>
  );
}
