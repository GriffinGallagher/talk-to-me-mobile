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

function validateAge(age: string): boolean {
  const ageNum = parseInt(age, 10);
  return !isNaN(ageNum) && ageNum >= 18 && ageNum <= 100;
}

export default function SignUpScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    age: "",
    phoneNumber: "",
    password: "",
  });

  const handleSubmit = async () => {
    if (!validateAge(formData.age)) {
      Alert.alert(
        "Invalid age",
        "You must be between 18 and 100 years old."
      );
      return;
    }

    const formattedPhone = formatPhoneNumber(formData.phoneNumber);
    if (formattedPhone.length < 10) {
      Alert.alert("Invalid phone number", "Please enter a valid phone number.");
      return;
    }

    if (formData.password.length < 6) {
      Alert.alert("Invalid password", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const signupData = {
        firstName: formData.firstName.trim(),
        age: parseInt(formData.age, 10),
        phoneNumber: formattedPhone,
        password: formData.password,
        ...(skipVerification && { skipVerification: true }),
      };

      await AsyncStorage.setItem(AUTH_KEYS.signupData, JSON.stringify(signupData));

      if (skipVerification) {
        Alert.alert("Dev mode", "Skipping phone verification (no SMS).");
        router.push("/verify-phone");
        setLoading(false);
        return;
      }

      const response = await supabase.functions.invoke("twilio-send-code", {
        body: { phoneNumber: formattedPhone },
      });

      if (response.error) {
        const message = await getEdgeFunctionErrorMessage(
          response.error,
          "Failed to send verification code"
        );
        throw new Error(message);
      }

      Alert.alert("Verification code sent!", "Check your phone for the SMS code.");
      router.push("/verify-phone");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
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
          <Text style={styles.title}>Join TLKD</Text>
          <Text style={styles.subtitle}>
            Connect with people through quick video calls
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>First Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your first name"
            placeholderTextColor="#999"
            value={formData.firstName}
            onChangeText={(t) => setFormData({ ...formData, firstName: t })}
            maxLength={50}
            autoCapitalize="words"
            editable={!loading}
          />

          <Text style={styles.label}>Age</Text>
          <TextInput
            style={styles.input}
            placeholder="18-100"
            placeholderTextColor="#999"
            value={formData.age}
            onChangeText={(t) => setFormData({ ...formData, age: t })}
            keyboardType="number-pad"
            editable={!loading}
          />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            placeholder="+1 (555) 000-0000"
            placeholderTextColor="#999"
            value={formData.phoneNumber}
            onChangeText={(t) => setFormData({ ...formData, phoneNumber: t })}
            keyboardType="phone-pad"
            autoCapitalize="none"
            editable={!loading}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Create a secure password (min 6 characters)"
            placeholderTextColor="#999"
            value={formData.password}
            onChangeText={(t) => setFormData({ ...formData, password: t })}
            secureTextEntry
            autoCapitalize="none"
            editable={!loading}
          />

          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              Your phone number and handle are only shared if you choose. We respect your privacy.
            </Text>
          </View>

          <Text style={styles.termsText}>
            By signing up, you agree to our{" "}
            <Text style={styles.linkText} onPress={() => router.push("/terms")}>
              Terms of Service
            </Text>
            {" "}and{" "}
            <Text style={styles.linkText} onPress={() => router.push("/privacy")}>
              Privacy Policy
            </Text>
            .
          </Text>

          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Continue</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Already have an account?{" "}
            <Text style={styles.linkText} onPress={() => router.push("/login")}>
              Log in
            </Text>
          </Text>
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
  notice: {
    backgroundColor: "rgba(0,0,0,0.04)",
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
  },
  noticeText: {
    fontSize: 14,
    color: "#666",
  },
  termsText: {
    fontSize: 12,
    color: "#666",
    marginBottom: 20,
    textAlign: "center",
  },
  linkText: {
    color: "#007AFF",
    fontWeight: "500",
  },
  button: {
    backgroundColor: "#007AFF",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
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
});
