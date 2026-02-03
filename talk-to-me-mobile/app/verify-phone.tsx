import { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../lib/supabase/client";
import { getEdgeFunctionErrorMessage } from "../lib/supabase/edgeFunctionError";
import { AUTH_KEYS } from "../lib/auth-context";

interface SignupData {
  firstName: string;
  age: number;
  phoneNumber: string;
  password: string;
  skipVerification?: boolean;
}

export default function VerifyPhoneScreen() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [signupData, setSignupData] = useState<SignupData | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const stored = await AsyncStorage.getItem(AUTH_KEYS.signupData);
      if (cancelled) return;
      if (!stored) {
        router.replace("/signup");
        return;
      }
      setSignupData(JSON.parse(stored));
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const createAccountAndContinue = async (data: SignupData) => {
    const digits = data.phoneNumber.replace(/\D/g, "");
    const pseudoEmail = `p${digits}@phone.talktome.app`;

    const functionName = data.skipVerification ? "dev-create-user" : "complete-signup";
    const res = await supabase.functions.invoke(functionName, {
      body: {
        phoneNumber: data.phoneNumber,
        password: data.password,
        firstName: String(data.firstName).trim(),
        age: Number(data.age),
      },
    });

    if (res.error) {
      const message = await getEdgeFunctionErrorMessage(
        res.error,
        data.skipVerification ? "Dev signup failed" : "Sign-up failed"
      );
      throw new Error(message);
    }

    const payload = res.data as {
      success?: boolean;
      code?: string;
      error?: string;
      token?: { access_token: string; refresh_token: string };
    };

    if (payload?.code === "already_exists" || payload?.success) {
      if (payload?.token) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: payload.token.access_token,
          refresh_token: payload.token.refresh_token,
        });
        if (sessionError) {
          Alert.alert(
            "Account exists",
            "Log in on the login page with this phone and password."
          );
          await AsyncStorage.removeItem(AUTH_KEYS.signupData);
          router.replace("/login");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: pseudoEmail,
          password: data.password,
        });
        if (signInError) {
          Alert.alert(
            "Account exists",
            "Log in on the login page with this phone and password."
          );
          await AsyncStorage.removeItem(AUTH_KEYS.signupData);
          router.replace("/login");
          return;
        }
      }
      await AsyncStorage.removeItem(AUTH_KEYS.signupData);
      Alert.alert("Phone verified!", "Let's set up your profile.");
      router.replace("/");
      return;
    }
    if (payload?.error) throw new Error(payload.error);
  };

  const handleVerify = async () => {
    if (!signupData) return;
    if (!signupData.skipVerification && code.length !== 6) return;

    setLoading(true);
    try {
      if (!signupData.skipVerification) {
        const verifyResponse = await supabase.functions.invoke("twilio-verify-code", {
          body: { phoneNumber: signupData.phoneNumber, code },
        });

        if (verifyResponse.error) {
          const message = await getEdgeFunctionErrorMessage(
            verifyResponse.error,
            "Verification failed"
          );
          throw new Error(message);
        }
        if (!verifyResponse.data?.valid) {
          const status = (verifyResponse.data as { status?: string })?.status;
          if (status === "pending") {
            throw new Error("Invalid verification code. Please check the code and try again.");
          }
          if (status === "canceled" || status === "expired") {
            throw new Error("Verification expired. Please request a new code.");
          }
          throw new Error("Invalid verification code");
        }
      }

      await createAccountAndContinue(signupData);
    } catch (err: unknown) {
      let description = err instanceof Error ? err.message : "Invalid code. Please try again.";
      if (
        description.toLowerCase().includes("rate limit") ||
        description.toLowerCase().includes("too many")
      ) {
        description = description.toLowerCase().includes("email")
          ? "Too many sign-up attempts. Please wait about an hour and try again."
          : "Too many verification attempts. Please wait 5–10 minutes, then try again or use Resend code.";
      } else if (
        description.includes("requested resource") ||
        description.includes("not found") ||
        description.includes("expired or not found")
      ) {
        description =
          "Verification expired or not found. Codes expire in 10 minutes. Tap Resend code, then enter the new code right away.";
      }
      Alert.alert("Verification failed", description);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!signupData) return;

    setResending(true);
    try {
      const response = await supabase.functions.invoke("twilio-send-code", {
        body: { phoneNumber: signupData.phoneNumber },
      });

      if (response.error) {
        const message = await getEdgeFunctionErrorMessage(
          response.error,
          "Failed to resend code."
        );
        throw new Error(message);
      }

      Alert.alert("Code resent!", "Check your phone for the new code.");
    } catch (err: unknown) {
      let description = err instanceof Error ? err.message : "Failed to resend code.";
      if (
        description.toLowerCase().includes("rate limit") ||
        description.toLowerCase().includes("too many")
      ) {
        description = "Too many attempts. Please wait 5–10 minutes before resending.";
      }
      Alert.alert("Error", description);
    } finally {
      setResending(false);
    }
  };

  if (!ready) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  const maskedPhone = signupData?.phoneNumber
    ? `${signupData.phoneNumber.slice(0, -4)}****`
    : "";

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        <View style={styles.content}>
          <Text style={styles.title}>
            {signupData?.skipVerification ? "Create account (dev)" : "Verify Your Phone"}
          </Text>
          <Text style={styles.subtitle}>
            {signupData?.skipVerification ? (
              <>Phone: <Text style={styles.phoneHighlight}>{maskedPhone}</Text></>
            ) : (
              <>
                Enter the 6-digit code sent to{"\n"}
                <Text style={styles.phoneHighlight}>{maskedPhone}</Text>
              </>
            )}
          </Text>
        </View>

        {signupData?.skipVerification ? (
          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleVerify}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Create account</Text>
            )}
          </Pressable>
        ) : (
          <>
            <Text style={styles.label}>Verification Code</Text>
            <TextInput
              style={[styles.input, styles.codeInput]}
              placeholder="000000"
              placeholderTextColor="#999"
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              editable={!loading}
            />

            <Pressable
              style={[
                styles.button,
                (code.length !== 6 || loading) && styles.buttonDisabled,
              ]}
              onPress={handleVerify}
              disabled={code.length !== 6 || loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Verify Phone</Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleResend}
              disabled={resending}
              style={styles.resendButton}
            >
              {resending ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : (
                <Text style={styles.resendText}>Resend code</Text>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  backButton: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingRight: 16,
    marginBottom: 16,
  },
  backText: {
    fontSize: 16,
    color: "#666",
  },
  content: {
    marginBottom: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#111",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    lineHeight: 24,
  },
  phoneHighlight: {
    color: "#111",
    fontWeight: "600",
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#111",
    marginBottom: 16,
  },
  codeInput: {
    textAlign: "center",
    fontSize: 22,
    letterSpacing: 8,
  },
  button: {
    backgroundColor: "#007AFF",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
  resendButton: {
    alignItems: "center",
    paddingVertical: 12,
  },
  resendText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "500",
  },
});
