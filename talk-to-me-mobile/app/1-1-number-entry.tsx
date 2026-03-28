import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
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

const EXIT_ANIMATION_MS = 450;

export default function EmailEntryScreen() {
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const agreementOpacity = useRef(new Animated.Value(1)).current;
  const hasTriggeredExit = useRef(false);
  const [email, setEmail] = useState("");
  const [legalBubble, setLegalBubble] = useState<"privacy" | "terms" | null>(null);

  // Accept any .edu address (US college/university email)
  const isValidSchoolEmail = /^[^\s@]+@[^\s@]+\.edu$/i.test(email.trim());

  // Entrance: slide up and fade in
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

  const handleContinue = () => {
    if (!isValidSchoolEmail || hasTriggeredExit.current) return;
    hasTriggeredExit.current = true;

    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -windowHeight,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
      Animated.timing(agreementOpacity, {
        toValue: 0,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished) return;

      const trimmed = email.trim();
      router.push({
        pathname: "/2-1-email-verification",
        params: { email: trimmed, mode: "signup" },
      });
    });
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
          contentContainerStyle={[styles.scrollContent, { flexGrow: 0 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[
              styles.card,
              {
                transform: [{ translateY: slideAnim }],
                opacity: opacityAnim,
              },
            ]}
          >
            <Text style={styles.hero}>What&apos;s your school email?</Text>

            <View style={styles.inputCard}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@yourschool.edu"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.phoneInput}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <Text
              style={[
                styles.helperText,
                email.length > 0 && !isValidSchoolEmail && styles.helperTextError,
              ]}
            >
              For user safety, you have to sign up with your College/University email.
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.continueButton,
                pressed && styles.continueButtonPressed,
                !isValidSchoolEmail && styles.continueButtonDisabled,
              ]}
              onPress={handleContinue}
              disabled={!isValidSchoolEmail}
            >
              <Text
                style={[
                  styles.continueButtonLabel,
                  !isValidSchoolEmail && styles.continueButtonLabelDisabled,
                ]}
              >
                Continue
              </Text>
            </Pressable>
          </Animated.View>
        </ScrollView>

        <Animated.Text style={[styles.agreementNote, { opacity: agreementOpacity }]}>
          By signing up, you agree to our{" "}
          <Text style={styles.agreementLink} onPress={() => setLegalBubble("privacy")}>
            Privacy Policy
          </Text>
          {" "}and{" "}
          <Text style={styles.agreementLink} onPress={() => setLegalBubble("terms")}>
            Terms of Service
          </Text>
          .
        </Animated.Text>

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
  content: {
    flex: 1,
  },
  scrollContent: {
    justifyContent: "flex-start",
    paddingTop: 80,
  },
  card: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  hero: {
    fontSize: theme.typography.title,
    fontWeight: "800",
    color: theme.colors.text,
    marginBottom: theme.spacing.xl,
  },
  inputCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3E3E5",
    borderRadius: theme.radius.card,
    paddingLeft: 0,
    paddingRight: theme.spacing.lg,
    height: theme.inputHeight,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  countryCodeBubble: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.sm,
    borderTopLeftRadius: theme.radius.card,
    borderBottomLeftRadius: theme.radius.card,
  },
  countryCodeBubblePressed: {
    backgroundColor: theme.colors.primaryPressed,
  },
  countryFlag: {
    fontSize: 22,
    marginRight: 6,
  },
  countryCode: {
    fontSize: theme.typography.body,
    fontWeight: "600",
    color: theme.colors.white,
  },
  inputDivider: {
    width: 1,
    height: 24,
    backgroundColor: theme.colors.border,
    marginLeft: theme.spacing.xs,
    marginRight: theme.spacing.sm,
    borderRadius: 1,
  },
  phoneInput: {
    flex: 1,
    fontSize: theme.typography.body,
    color: theme.colors.text,
    paddingVertical: 0,
    paddingLeft: theme.spacing.md,
  },
  helperText: {
    marginTop: theme.spacing.sm,
    fontSize: theme.typography.footnote,
    color: theme.colors.textMuted,
  },
  helperTextError: {
    color: theme.colors.danger ?? "#B00020",
  },
  continueButton: {
    marginTop: theme.spacing.xl,
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  continueButtonPressed: {
    opacity: 0.9,
  },
  continueButtonDisabled: {
    backgroundColor: theme.colors.border,
  },
  continueButtonLabel: {
    fontSize: theme.typography.body,
    fontWeight: "700",
    color: theme.colors.white,
  },
  continueButtonLabelDisabled: {
    color: theme.colors.textMuted,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: theme.colors.backgroundAlt,
    borderTopLeftRadius: theme.radius.card * 1.2,
    borderTopRightRadius: theme.radius.card * 1.2,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
    maxHeight: "70%",
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: "center",
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  modalTitle: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  countryList: {
    maxHeight: 320,
  },
  countryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.input,
  },
  countryRowPressed: {
    backgroundColor: theme.colors.border,
  },
  countryRowFlag: {
    fontSize: 24,
    marginRight: theme.spacing.sm,
  },
  countryRowName: {
    flex: 1,
    fontSize: theme.typography.body,
    color: theme.colors.text,
    fontWeight: "500",
  },
  countryRowDial: {
    fontSize: theme.typography.callout,
    color: theme.colors.textSecondary,
    fontWeight: "600",
  },
  modalCloseButton: {
    alignSelf: "center",
    marginTop: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xl,
  },
  modalCloseText: {
    fontSize: theme.typography.body,
    fontWeight: "600",
    color: theme.colors.primary,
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
});

