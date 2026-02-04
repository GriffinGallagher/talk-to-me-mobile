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
import { theme } from "../lib/theme";

/**
 * Static UI mock for the main menu screen.
 *
 * Designed to visually match the warm, premium style of the
 * 1-number-entry screen while following the provided
 * main menu layout (TTM title, "School" pill, primary action buttons).
 */
export default function MainMenuScreen() {
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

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
            <View style={styles.header}>
              <View style={styles.segmentPill}>
                <Text style={styles.segmentLabel}>School</Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={{ flex: 1 }} />
                <View style={styles.iconDot} />
                <View style={styles.iconDot} />
                <View style={styles.iconDot} />
              </View>

              <View style={styles.actions}>
                <Pressable style={styles.primaryButton}>
                  <Text style={styles.primaryButtonLabel}>Meet at OSU</Text>
                </Pressable>

                <Pressable style={styles.primaryButton}>
                  <Text style={styles.primaryButtonLabel}>Meet in City</Text>
                </Pressable>

                <Pressable style={styles.primaryButton}>
                  <Text style={styles.primaryButtonLabel}>View your Likes</Text>
                </Pressable>
              </View>

              <View style={styles.footerLinks}>
                <Pressable>
                  <Text style={styles.link}>Privacy Policy</Text>
                </Pressable>
                <Pressable>
                  <Text style={styles.link}>TOS</Text>
                </Pressable>
              </View>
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
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  iconDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.textSecondary,
    opacity: 0.5,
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
  footerLinks: {
    flexDirection: "row",
    justifyContent: "flex-start",
    gap: theme.spacing.md,
    marginTop: theme.spacing.lg,
  },
  link: {
    fontSize: theme.typography.footnote,
    color: theme.colors.primary,
    textDecorationLine: "underline",
  },
});

