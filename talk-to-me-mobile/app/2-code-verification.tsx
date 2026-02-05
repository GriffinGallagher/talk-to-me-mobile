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
  useWindowDimensions,
  PanResponder,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../lib/theme";

const CODE_LENGTH = 6;
const EXIT_ANIMATION_MS = 450;
const DRAG_BACK_THRESHOLD = 70;

/** Mask phone for display: ****-***-1234 */
function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "****-***-****";
  return `****-***-${digits.slice(-4)}`;
}

export default function CodeVerificationScreen() {
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const { phone, mode } = useLocalSearchParams<{ phone?: string; mode?: string }>();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const hasTriggeredExit = useRef(false);
  const hasTriggeredBack = useRef(false);
  const [cardHeight, setCardHeight] = useState(0);
  const [code, setCode] = useState("");
  const inputRef = useRef<TextInput>(null);

  const goBack = () => {
    if (hasTriggeredBack.current) return;
    hasTriggeredBack.current = true;
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 80,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
      Animated.timing(dragY, {
        toValue: 0,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: EXIT_ANIMATION_MS,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        router.replace("/1-1-number-entry");
      }
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return gestureState.dy > 10;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          dragY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy >= DRAG_BACK_THRESHOLD) {
          goBack();
        } else {
          Animated.spring(dragY, {
            toValue: 0,
            useNativeDriver: true,
            friction: 8,
          }).start();
        }
      },
    })
  ).current;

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

  // When code is complete (6 digits): exit animation then navigate to 3 (no account) or 9 (has account)
  useEffect(() => {
    if (code.length !== CODE_LENGTH || hasTriggeredExit.current) return;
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
    ]).start(({ finished }) => {
      if (finished) {
        const hasAccount = mode === "login";
        if (hasAccount) {
          router.push("/9-main-menu");
        } else {
          router.push({
            pathname: "/3-account-creation",
            params: { phone: phone ?? "" },
          });
        }
      }
    });
  }, [code.length, mode, phone, windowHeight, slideAnim, opacityAnim, router]);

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
    router.replace("/1-1-number-entry");
  }, [phone, router]);

  const handleResend = () => {
    // UI only: button not configured (no backend)
  };

  const displayPhone = phone || "";
  const masked = displayPhone ? maskPhone(displayPhone) : "****-***-****";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.container}>
        <Text style={styles.backgroundWordmark}>
          <Text style={styles.backgroundWordmarkTalk}>TALK{"\n"}</Text>
          TO{"\n"}ME
        </Text>

        <Pressable style={styles.backHeader} onPress={goBack} hitSlop={12}>
          <Ionicons name="chevron-up" size={22} color={theme.colors.textMuted} />
          <Text style={styles.backLabel}>back</Text>
        </Pressable>
        <View style={styles.topSection} />
        <View
          style={[
            styles.cardWrapper,
            cardHeight > 0 && { marginTop: -cardHeight / 2 },
          ]}
        >
          <Animated.View
            onLayout={onCardLayout}
            {...panResponder.panHandlers}
            style={[
              styles.card,
              {
                transform: [{ translateY: Animated.add(slideAnim, dragY) }],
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
  backHeader: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: 6,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  backLabel: {
    fontSize: theme.typography.callout,
    color: theme.colors.textMuted,
    fontWeight: "500",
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
});
