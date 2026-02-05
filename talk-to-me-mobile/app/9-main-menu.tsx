import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Animated,
  Modal,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { theme } from "../lib/theme";
import {
  PRIVACY_POLICY_TITLE,
  PRIVACY_POLICY_TEXT,
  TERMS_OF_SERVICE_TITLE,
  TERMS_OF_SERVICE_TEXT,
} from "../lib/legalContent";
import { Ionicons } from "@expo/vector-icons";

/**
 * Static UI mock for the main menu screen.
 *
 * Designed to visually match the warm, premium style of the
 * 1-number-entry screen while following the provided
 * main menu layout (TTM title, "School" pill, primary action buttons).
 */
export default function MainMenuScreen() {
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const [legalBubble, setLegalBubble] = useState<"privacy" | "terms" | null>(null);
  const [isOnline, setIsOnline] = useState(false);
  const [showOnlineDisclaimer, setShowOnlineDisclaimer] = useState(false);
  const [dontShowOnlineDisclaimerAgain, setDontShowOnlineDisclaimerAgain] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [statusToastVisible, setStatusToastVisible] = useState(false);
  const statusToastTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideAnim, opacityAnim]);

  const showStatusToast = (online: boolean) => {
    if (statusToastTimeoutRef.current !== null) {
      clearTimeout(statusToastTimeoutRef.current);
    }
    setStatusToast(
      online
        ? "You're online! Your profile is visible to other users."
        : "You're offline. Your profile is no longer visible to other users."
    );
    setStatusToastVisible(true);
    statusToastTimeoutRef.current = setTimeout(() => {
      setStatusToastVisible(false);
    }, 3000) as unknown as number;
  };

  const handleToggleOnline = () => {
    if (!isOnline) {
      if (dontShowOnlineDisclaimerAgain) {
        setIsOnline(true);
        showStatusToast(true);
      } else {
        setShowOnlineDisclaimer(true);
      }
    } else {
      setIsOnline(false);
      showStatusToast(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <Text style={styles.backgroundWordmark}>
          <Text style={styles.backgroundWordmarkTalk}>TALK{"\n"}</Text>
          TO{"\n"}ME
        </Text>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.mainBlock,
              {
                transform: [{ translateY: slideAnim }],
                opacity: opacityAnim,
              },
            ]}
          >
            <View style={styles.pillsContainer}>
              <View style={styles.pillRow}>
                <Text style={styles.pillLabel}>Make My Profile Discoverable</Text>
                <Pressable
                  style={({ pressed }) => [
                    styles.switchPressable,
                    pressed && styles.switchPressablePressed,
                  ]}
                  onPress={handleToggleOnline}
                >
                  <View
                    style={[
                      styles.switchTrack,
                      isOnline && styles.switchTrackOn,
                      { justifyContent: isOnline ? "flex-end" : "flex-start" },
                    ]}
                  >
                    <View style={styles.switchThumb} />
                  </View>
                </Pressable>
              </View>

              <Pressable
                style={styles.redPill}
                onPress={() => router.push("/10-profile-view")}
              >
                <Text style={styles.redPillLabel}>Browse Profiles</Text>
              </Pressable>

              <Pressable
                style={styles.redPill}
                onPress={() => router.push("/11-incoming-call-profile")}
              >
                <Text style={styles.redPillLabel}>My Call Requests</Text>
              </Pressable>

              <Pressable
                style={styles.redPill}
                onPress={() => router.push("/12-your-likes")}
              >
                <Text style={styles.redPillLabel}>My Likes</Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>

        <Modal
          visible={showOnlineDisclaimer}
          transparent
          animationType="fade"
          onRequestClose={() => setShowOnlineDisclaimer(false)}
        >
          <Pressable
            style={styles.disclaimerBackdrop}
            onPress={() => setShowOnlineDisclaimer(false)}
          >
            <View style={styles.disclaimerCard}>
              <Text style={styles.disclaimerTitle}>Go Online?</Text>
              <Text style={styles.disclaimerBody}>
                Toggling this on allows people to view your profile and send you call requests.
                Proceed?
              </Text>

              <Pressable
                style={styles.disclaimerPrimaryButton}
                onPress={() => {
                  setIsOnline(true);
                  setShowOnlineDisclaimer(false);
                  showStatusToast(true);
                }}
              >
                <Text style={styles.disclaimerPrimaryLabel}>Let&apos;s go!</Text>
              </Pressable>

              <Pressable
                style={styles.disclaimerSecondaryButton}
                onPress={() => setShowOnlineDisclaimer(false)}
              >
                <Text style={styles.disclaimerSecondaryLabel}>No thanks.</Text>
              </Pressable>

              <Pressable
                style={styles.disclaimerCheckboxRow}
                onPress={() =>
                  setDontShowOnlineDisclaimerAgain((prev) => !prev)
                }
              >
                <View
                  style={[
                    styles.disclaimerCheckbox,
                    dontShowOnlineDisclaimerAgain &&
                      styles.disclaimerCheckboxChecked,
                  ]}
                />
                <Text style={styles.disclaimerCheckboxLabel}>
                  Don&apos;t show this again
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>

        <Text style={styles.agreementNote}>
          View our{" "}
          <Text style={styles.agreementLink} onPress={() => setLegalBubble("privacy")}>
            Privacy Policy
          </Text>
          {" "}and{" "}
          <Text style={styles.agreementLink} onPress={() => setLegalBubble("terms")}>
            Terms of Service
          </Text>
          .
        </Text>

        {statusToastVisible && statusToast && (
          <View style={styles.statusToastContainer}>
            <Text style={styles.statusToastText}>{statusToast}</Text>
          </View>
        )}

        <Modal
          visible={legalBubble !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setLegalBubble(null)}
        >
          <View style={styles.legalBackdrop}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setLegalBubble(null)}
            />
            <View style={[styles.legalBubble, { height: windowHeight * 0.8 }]}>
              <View style={styles.legalBubbleHeader}>
                <Text style={styles.legalBubbleTitle}>
                  {legalBubble === "privacy" ? PRIVACY_POLICY_TITLE : TERMS_OF_SERVICE_TITLE}
                </Text>
                <Pressable
                  hitSlop={10}
                  style={styles.legalCloseBubble}
                  onPress={() => setLegalBubble(null)}
                >
                  <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
                </Pressable>
              </View>
              <ScrollView
                style={[styles.legalScroll, { height: Math.max(200, windowHeight * 0.8 - 72) }]}
                contentContainerStyle={styles.legalScrollContent}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
              >
                <Text style={styles.legalBody}>
                  {legalBubble === "privacy" ? PRIVACY_POLICY_TEXT : TERMS_OF_SERVICE_TEXT}
                </Text>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    position: "relative",
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.lg,
    justifyContent: "flex-start",
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xl,
  },
  mainBlock: {
    flex: 1,
  },
  pillsContainer: {
    marginTop: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  pillRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.button * 1.2,
    backgroundColor: theme.colors.primary,
  },
  pillLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.white,
  },
  switchPressable: {
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xs / 2,
  },
  switchPressablePressed: {
    opacity: 0.8,
  },
  switchTrack: {
    width: 52,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#D1D1D6",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 2,
  },
  switchTrackOn: {
    backgroundColor: "#34C759",
  },
  switchThumb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.white,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  redPill: {
    height: theme.buttonHeight,
    borderRadius: theme.radius.button * 1.2,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  redPillLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.white,
  },
  backgroundWordmark: {
    position: "absolute",
    top: 360,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.sm,
    textAlign: "left",
    fontSize: 180,
    lineHeight: 130,
    fontWeight: "900",
    letterSpacing: 0.5,
    color: theme.colors.primary,
    opacity: 0.06,
  },
  backgroundWordmarkTalk: {
    fontSize: 130,
    lineHeight: 150,
    marginTop: -10,
  },
  header: {
    marginBottom: theme.spacing.xl,
  },
  logo: {
    fontSize: theme.typography.title,
    fontWeight: "900",
    letterSpacing: 2,
    color: theme.colors.text,
    textAlign: "center",
    marginBottom: theme.spacing.md,
  },
  segmentPill: {
    alignSelf: "center",
    paddingHorizontal: theme.spacing.xl,
    height: 44,
    borderRadius: 999,
    backgroundColor: theme.colors.backgroundAlt,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  segmentLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.text,
    textAlign: "center",
  },
  card: {
    flex: 1,
    marginTop: theme.spacing.lg,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.backgroundAlt,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.lg,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
    justifyContent: "space-between",
  },
  actions: {
    gap: theme.spacing.md,
  },
  primaryButton: {
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryButtonLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.white,
  },
  agreementNote: {
    fontSize: theme.typography.footnote,
    color: theme.colors.textMuted,
    textAlign: "center",
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  agreementLink: {
    color: theme.colors.primary,
    fontWeight: "600",
  },
  legalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: theme.spacing.lg,
  },
  legalBubble: {
    flexDirection: "column",
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    width: "100%",
    maxWidth: 400,
    height: "80%",
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    overflow: "hidden",
  },
  legalBubbleHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  legalBubbleTitle: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
    flex: 1,
  },
  legalCloseBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  legalScroll: {
    flexGrow: 0,
  },
  legalScrollContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  legalBody: {
    fontSize: theme.typography.footnote,
    lineHeight: 20,
    color: theme.colors.textSecondary,
  },
  disclaimerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: theme.spacing.lg,
  },
  disclaimerCard: {
    width: "100%",
    maxWidth: 400,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.backgroundAlt,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.lg,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  disclaimerTitle: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  disclaimerBody: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.lg,
  },
  disclaimerPrimaryButton: {
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing.sm,
  },
  disclaimerPrimaryLabel: {
    fontSize: theme.typography.body,
    fontWeight: "600",
    color: theme.colors.white,
  },
  disclaimerSecondaryButton: {
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing.md,
  },
  disclaimerSecondaryLabel: {
    fontSize: theme.typography.body,
    fontWeight: "500",
    color: theme.colors.text,
  },
  disclaimerCheckboxRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  disclaimerCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: theme.spacing.sm,
    backgroundColor: theme.colors.background,
  },
  disclaimerCheckboxChecked: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  disclaimerCheckboxLabel: {
    fontSize: theme.typography.footnote,
    color: theme.colors.textSecondary,
  },
  statusToastContainer: {
    position: "absolute",
    left: theme.spacing.lg,
    right: theme.spacing.lg,
    bottom: theme.spacing.lg * 2.2,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.card,
    backgroundColor: "rgba(0,0,0,0.85)",
    alignItems: "center",
  },
  statusToastText: {
    fontSize: theme.typography.footnote,
    color: theme.colors.white,
    textAlign: "center",
  },
});

