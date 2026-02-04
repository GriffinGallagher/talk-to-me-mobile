import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  LayoutChangeEvent,
  TextInput,
  Pressable,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { theme } from "../lib/theme";

const CODE_LENGTH = 6;

/** Mask phone for display: ****-***-1234 */
function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "****-***-****";
  return `****-***-${digits.slice(-4)}`;
}

export default function CodeVerificationScreen() {
  const router = useRouter();
  const { phone, mode } = useLocalSearchParams<{ phone?: string; mode?: string }>();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const [cardHeight, setCardHeight] = useState(0);
  const [code, setCode] = useState("");
  const inputRef = useRef<TextInput>(null);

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

  const onCardLayout = (e: LayoutChangeEvent) => {
    const { height } = e.nativeEvent.layout;
    setCardHeight(height);
  };

  const onChangeCode = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
  };

  const focusInput = () => {
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (phone) return;
    router.replace("/1-number-entry");
  }, [phone, router]);

  const handleResend = () => {
    // UI only: button not configured (no backend)
  };

  const handleContinue = () => {
    // UI only: navigate to next screen (no backend verification)
    if (phone) {
      router.push({ pathname: "/3-account-creation", params: { phone } });
    }
  };

  const displayPhone = phone || "";
  const masked = displayPhone ? maskPhone(displayPhone) : "****-***-****";
  const canContinue = code.length === CODE_LENGTH;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <Text style={styles.backgroundWordmark}>
          <Text style={styles.backgroundWordmarkTalk}>TALK{"\n"}</Text>
          TO{"\n"}ME
        </Text>

        <View style={styles.topSection} />
        <View
          style={[
            styles.cardWrapper,
            cardHeight > 0 && { marginTop: -cardHeight / 2 },
          ]}
        >
          <Animated.View
            onLayout={onCardLayout}
            style={[
              styles.card,
              {
                transform: [{ translateY: slideAnim }],
                opacity: opacityAnim,
              },
            ]}
          >
            <Text style={styles.subtitle}>
              We just sent a code to{"\n"}
              <Text style={styles.subtitleEm}>{masked}</Text>
            </Text>

            <Pressable style={styles.codeRow} onPress={focusInput}>
              <TextInput
                ref={inputRef}
                style={styles.hiddenInput}
                value={code}
                onChangeText={onChangeCode}
                keyboardType="number-pad"
                maxLength={CODE_LENGTH}
                autoComplete="one-time-code"
                autoFocus={false}
                caretHidden
                accessibilityLabel="Verification code"
              />
              {Array.from({ length: CODE_LENGTH }).map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.codeBox,
                    code.length === index && styles.codeBoxFocused,
                  ]}
                >
                  <Text style={styles.codeDigit}>{code[index] ?? ""}</Text>
                </View>
              ))}
            </Pressable>

            <View style={styles.resendBlock}>
              <Text style={styles.resendLine}>
                Didn't receive a code?{" "}
                <Text style={styles.resendLink} onPress={handleResend}>
                  Resend
                </Text>
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.continueButton,
                !canContinue && styles.continueButtonDisabled,
                pressed && canContinue && styles.continueButtonPressed,
              ]}
              onPress={handleContinue}
              disabled={!canContinue}
            >
              <Text style={styles.continueButtonLabel}>Continue</Text>
            </Pressable>
          </Animated.View>
        </View>
        <View style={styles.bottomSection} />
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
  topSection: {
    flex: 5,
  },
  cardWrapper: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 340,
  },
  bottomSection: {
    flex: 7,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xl,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  subtitle: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.xl,
  },
  subtitleEm: {
    color: theme.colors.text,
    fontWeight: "600",
  },
  codeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    maxWidth: 320,
    marginBottom: theme.spacing.xl,
    position: "relative",
  },
  hiddenInput: {
    position: "absolute",
    width: 1,
    height: 1,
    opacity: 0,
    padding: 0,
  },
  codeBox: {
    flex: 1,
    height: theme.inputHeight,
    marginHorizontal: 4,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.inputBg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  codeBoxFocused: {
    borderColor: theme.colors.borderFocus,
  },
  codeDigit: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.text,
  },
  resendBlock: {
    marginTop: theme.spacing.lg,
  },
  resendLine: {
    fontSize: theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.xs,
  },
  resendLink: {
    color: theme.colors.primary,
    fontWeight: "600",
  },
  continueButton: {
    marginTop: theme.spacing.xl,
    height: theme.buttonHeight ?? 52,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueButtonPressed: {
    opacity: 0.9,
  },
  continueButtonLabel: {
    fontSize: theme.typography.body,
    fontWeight: "700",
    color: theme.colors.white,
  },
});
