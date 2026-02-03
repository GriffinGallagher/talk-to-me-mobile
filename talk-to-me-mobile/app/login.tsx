import { useState } from "react";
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

const skipVerification = process.env.EXPO_PUBLIC_SKIP_PHONE_VERIFICATION === "true";

function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (!cleaned.startsWith("+")) {
    return `+1${cleaned}`;
  }
  return cleaned;
}

export default function LoginScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [code, setCode] = useState("");
  const [devPassword, setDevPassword] = useState("");
  const [devLoading, setDevLoading] = useState(false);

  const handleSendCode = async () => {
    const formattedPhone = formatPhoneNumber(phoneNumber);
    if (formattedPhone.length < 10) {
      Alert.alert("Invalid phone number", "Please enter a valid phone number.");
      return;
    }

    setLoading(true);
    try {
      const { data: userId, error: lookupError } = await supabase.rpc("get_user_id_by_phone", {
        phone_number: formattedPhone,
      });

      if (lookupError || userId == null) {
        Alert.alert(
          "Account not found",
          "No account exists with this phone number. Please sign up."
        );
        setLoading(false);
        return;
      }

      const response = await supabase.functions.invoke("twilio-send-code", {
        body: { phoneNumber: formattedPhone },
      });

      if (response.error) {
        const message = await getEdgeFunctionErrorMessage(
          response.error,
          "Failed to send code. Please try again."
        );
        throw new Error(message);
      }

      await AsyncStorage.setItem(AUTH_KEYS.loginPhone, formattedPhone);
      Alert.alert("Code sent!", "Check your phone for the verification code.");
      setStep("code");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to send code. Please try again.";
      Alert.alert("Error", message);
    } finally {
      setLoading(false);
    }
  };

  const handleDevLogin = async () => {
    const formattedPhone = formatPhoneNumber(phoneNumber);
    if (formattedPhone.length < 10 || !devPassword.trim()) {
      Alert.alert("Invalid input", "Enter phone and password.");
      return;
    }
    setDevLoading(true);
    try {
      const digits = formattedPhone.replace(/\D/g, "");
      const pseudoEmail = `p${digits}@phone.talktome.app`;
      const { error } = await supabase.auth.signInWithPassword({
        email: pseudoEmail,
        password: devPassword,
      });
      if (error) throw error;
      Alert.alert("Logged in (dev)", "Welcome back!");
      router.replace("/");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Login failed.";
      Alert.alert("Error", message);
    } finally {
      setDevLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (code.length !== 6) {
      Alert.alert("Invalid code", "Please enter the 6-digit code.");
      return;
    }

    setLoading(true);
    try {
      const storedPhone = await AsyncStorage.getItem(AUTH_KEYS.loginPhone);
      if (!storedPhone) {
        throw new Error("Session expired. Please try again.");
      }

      const verifyResponse = await supabase.functions.invoke("twilio-verify-code", {
        body: { phoneNumber: storedPhone, code },
      });

      if (verifyResponse.error) {
        const message = await getEdgeFunctionErrorMessage(
          verifyResponse.error,
          "Invalid verification code"
        );
        throw new Error(message);
      }
      if (!verifyResponse.data?.valid) {
        throw new Error("Invalid verification code");
      }

      const { data: userId, error: lookupError } = await supabase.rpc("get_user_id_by_phone", {
        phone_number: storedPhone,
      });

      if (lookupError || userId == null) {
        throw new Error("Account not found");
      }

      const loginResponse = await supabase.functions.invoke("phone-login", {
        body: { phoneNumber: storedPhone },
      });

      if (loginResponse.error) {
        const message = await getEdgeFunctionErrorMessage(
          loginResponse.error,
          "Login failed. Please try again."
        );
        throw new Error(message);
      }

      const { token } = loginResponse.data as { token: { access_token: string; refresh_token: string } };
      const { error: signInError } = await supabase.auth.setSession({
        access_token: token.access_token,
        refresh_token: token.refresh_token,
      });

      if (signInError) throw signInError;

      await AsyncStorage.removeItem(AUTH_KEYS.loginPhone);
      Alert.alert("Welcome back!", "You've successfully logged in.");
      router.replace("/");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid code. Please try again.";
      Alert.alert("Error", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.logo}>TLKD</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>
            {step === "phone" ? "Welcome Back" : "Enter Code"}
          </Text>
          <Text style={styles.subtitle}>
            {step === "phone"
              ? "Log in with your phone number"
              : "Enter the 6-digit code we sent you"}
          </Text>
        </View>

        {skipVerification && (
          <View style={styles.devBox}>
            <Text style={styles.devLabel}>Dev: skip verification (no SMS)</Text>
            <TextInput
              style={styles.input}
              placeholder="+1 (555) 000-0000"
              placeholderTextColor="#999"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              placeholder="Your password"
              placeholderTextColor="#999"
              value={devPassword}
              onChangeText={setDevPassword}
              secureTextEntry
              autoCapitalize="none"
            />
            <Pressable
              style={[styles.button, styles.buttonSecondary, devLoading && styles.buttonDisabled]}
              onPress={handleDevLogin}
              disabled={devLoading}
            >
              {devLoading ? (
                <ActivityIndicator color="#333" />
              ) : (
                <Text style={styles.buttonTextSecondary}>Dev: Log in</Text>
              )}
            </Pressable>
          </View>
        )}

        {step === "phone" ? (
          <View style={styles.form}>
            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="+1 (555) 000-0000"
              placeholderTextColor="#999"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              autoCapitalize="none"
              editable={!loading}
            />
            <Pressable
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSendCode}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Send Code</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.form}>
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
              onPress={handleVerifyCode}
              disabled={code.length !== 6 || loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Log In</Text>
              )}
            </Pressable>
            <Pressable onPress={() => setStep("phone")} style={styles.linkButton}>
              <Text style={styles.linkText}>Use a different number</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Don't have an account?{" "}
            <Text style={styles.linkText} onPress={() => router.push("/signup")}>
              Sign up
            </Text>
          </Text>
          <View style={styles.legalRow}>
            <Text style={styles.linkTextSmall} onPress={() => router.push("/terms")}>
              Terms of Service
            </Text>
            <Text style={styles.footerText}> · </Text>
            <Text style={styles.linkTextSmall} onPress={() => router.push("/privacy")}>
              Privacy Policy
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  header: {
    paddingTop: 24,
    paddingBottom: 8,
  },
  logo: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#111",
  },
  content: {
    marginBottom: 24,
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
  },
  devBox: {
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.2)",
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  devLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  form: {
    marginBottom: 24,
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
  },
  buttonSecondary: {
    backgroundColor: "#e5e5ea",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
  buttonTextSecondary: {
    color: "#333",
    fontSize: 17,
    fontWeight: "600",
  },
  linkButton: {
    marginTop: 16,
    alignItems: "center",
  },
  linkText: {
    color: "#007AFF",
    fontSize: 16,
    fontWeight: "500",
  },
  footer: {
    marginTop: "auto",
    paddingTop: 24,
    alignItems: "center",
  },
  footerText: {
    fontSize: 15,
    color: "#666",
  },
  legalRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  linkTextSmall: {
    color: "#007AFF",
    fontSize: 12,
  },
});
