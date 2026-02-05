import { SafeAreaView } from "react-native-safe-area-context";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { theme } from "../lib/theme";

/** Mock phone so screens that require it don't redirect to 1-number-entry when opened from index */
const MOCK_PHONE = "15551234567";

const screens = [
  { route: "/0-entry", label: "0. Entry" },
  { route: "/1-number-entry", label: "1. Number entry" },
  { route: "/1-1-number-entry", label: "1.1 Email entry" },
  {
    route: "/2-code-verification",
    label: "2. Code verification",
    params: { phone: MOCK_PHONE },
  },
  {
    route: "/2-1-email-verification",
    label: "2.1 Email verification",
    params: { phone: MOCK_PHONE },
  },
  {
    route: "/3-account-creation",
    label: "3. Account creation",
    params: { phone: MOCK_PHONE },
  },
  { route: "/4-picture-entry", label: "4. Picture entry" },
  { route: "/5-face-verification", label: "5. Face verification" },
  { route: "/6-verification-error", label: "6. Verification error" },
  { route: "/7-add-school-city", label: "7. Add school / city" },
  { route: "/8-how-does-this-work", label: "8. How does this work?" },
  { route: "/9-main-menu", label: "9. Main menu" },
  { route: "/10-profile-view", label: "10. Browse Profiles" },
  { route: "/11-incoming-call-profile", label: "11. Call Requests" },
  { route: "/12-your-likes", label: "12. Your Likes" },
];

export default function DevMenuScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Text style={styles.title}>UI Mockups</Text>
        <Text style={styles.subtitle}>Tap a row to open that screen.</Text>
      </View>
      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        {screens.map((screen) => (
          <Pressable
            key={screen.route}
            style={({ pressed }) => [
              styles.item,
              pressed && styles.itemPressed,
            ]}
            onPress={() =>
              router.push(
                screen.params
                  ? { pathname: screen.route, params: screen.params }
                  : screen.route
              )
            }
          >
            <Text style={styles.itemLabel}>{screen.label}</Text>
            <Text style={styles.itemRoute}>{screen.route}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
  },
  title: {
    fontSize: theme.typography.title,
    fontWeight: "700",
    color: theme.colors.text,
    letterSpacing: -0.5,
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  item: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    marginTop: theme.spacing.sm,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  itemPressed: {
    opacity: 0.9,
  },
  itemLabel: {
    fontSize: theme.typography.body,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: 4,
  },
  itemRoute: {
    fontSize: theme.typography.footnote,
    color: theme.colors.textMuted,
  },
});
