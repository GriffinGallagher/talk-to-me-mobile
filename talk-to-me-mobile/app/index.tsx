import { useRouter } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useAuth } from "../lib/auth-context";

export default function HomeScreen() {
  const router = useRouter();
  const { user, loading, signOut } = useAuth();

  // Wait for auth to resolve; AuthRedirect will send unauthenticated users to /login
  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading…</Text>
      </View>
    );
  }

  // No user: redirect is happening to /login; show nothing meaningful
  if (!user) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Talk to Me</Text>
      <Text style={styles.subtitle}>Main menu</Text>

      <Pressable
        style={styles.button}
        onPress={() => router.push("/waiting-room?queue=local")}
      >
        <Text style={styles.buttonText}>Go to Waiting Room</Text>
      </Pressable>

      <Pressable style={styles.buttonSecondary} onPress={handleSignOut}>
        <Text style={styles.buttonTextSecondary}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    padding: 24,
    paddingTop: 48,
  },
  centered: {
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#666",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 32,
  },
  button: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 10,
    alignSelf: "stretch",
    alignItems: "center",
    marginBottom: 12,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  buttonSecondary: {
    backgroundColor: "#e5e5ea",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 10,
    alignSelf: "stretch",
    alignItems: "center",
  },
  buttonTextSecondary: {
    color: "#333",
    fontSize: 16,
    fontWeight: "600",
  },
});
