import React, { useEffect, useRef } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { theme } from "../lib/theme";

const EXIT_ANIMATION_MS = 350;

export default function VerificationErrorScreen() {
  const router = useRouter();
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const hasNavigated = useRef(false);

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

  const handleChangePicture = () => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -50,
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
        router.replace("/4-picture-entry");
      }
    });
  };

  const handleTryVerifyingAgain = () => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -50,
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
        router.replace("/5-face-verification");
      }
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
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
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
            <Text style={styles.message}>Hmm, something&apos;s not right</Text>

            <View style={styles.buttonStack}>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && { opacity: 0.9 },
                ]}
                onPress={handleChangePicture}
              >
                <Text style={styles.primaryButtonLabel}>Change My Picture</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && { opacity: 0.9 },
                ]}
                onPress={handleTryVerifyingAgain}
              >
                <Text style={styles.secondaryButtonLabel}>
                  Try Verifying Again
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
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
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.card,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xl,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  message: {
    fontSize: theme.typography.title2,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.xl,
  },
  buttonStack: {
    gap: theme.spacing.sm,
  },
  primaryButton: {
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.white,
  },
  secondaryButton: {
    marginTop: theme.spacing.sm,
    height: theme.buttonHeight,
    borderRadius: theme.radius.button,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FDE8EB",
  },
  secondaryButtonLabel: {
    fontSize: theme.typography.callout,
    fontWeight: "600",
    color: theme.colors.primary,
  },
});

